# Especificação de Segurança Firestore — Cifra Católica - Canção Nova

## 1. Invariantes de Dados (Data Invariants)
1. **Identidade e Admin**: Apenas contas Google com `email_verified == true` cujos e-mails sejam o administrador pré-configurado (`cantorescn@gmail.com`) ou registrados em `/admins/{uid}` possuem privilégio `isAdmin()`.
2. **Isolamento de PII**: Perfis em `/users/{userId}` e solicitações em `/registrationRequests/{requestId}` contêm dados pessoais (`email`, `whatsapp`, `birthDate`). Somente o próprio titular (`ownerId`/`userId == request.auth.uid`) ou `isAdmin()` pode ler esses documentos.
3. **Sem auto-elevação de privilégios**: Nenhum usuário comum pode criar `/users/{userId}` com `role == 'Admin'` ou `status == 'active'`, nem alterar `role`, `status` ou `uid` em atualizações posteriores.
4. **Integridade Temporal**: Todos os campos `createdAt` e `updatedAt` em operações de escrita devem corresponder exatamente ao timestamp do servidor (`request.time`).
5. **Esquema Estrito e Limites**: Todo documento valida chaves obrigatórias/permitidas (`hasAll`/`hasOnly`), tipos exatos, limites de tamanho em strings/arrays e IDs com padrão `^[a-zA-Z0-9_\-]+$` (máx. 128 chars).
6. **Projeção Pública, Escrita Restrita**: A tela do projetor (`/projector/live`) é legível publicamente para exibição na igreja, mas só pode ser alterada por `isAdmin()` ou por membro ativo verificado.
7. **Consultas Seguras (`list`)**: Nenhuma regra `allow list` confia apenas no cliente; todas avaliam `resource.data` (ex.: `approved == true`, `isPublic == true`, `ownerId == request.auth.uid` ou `isAdmin()`).

## 2. "Dirty Dozen" Payloads (Tentativas de Ataque Bloqueadas)
1. **Shadow Field Injection (`/songs/song-1`)**: Criar música com campo fantasma `isFeatured: true` não declarado no esquema -> `PERMISSION_DENIED`.
2. **Self-Assigned Admin (`/users/uid-attacker`)**: Usuário comum cria perfil com `role: "Admin"` e `status: "active"` -> `PERMISSION_DENIED`.
3. **Email Spoofing (`/settings/branding`)**: Token com `email: "cantorescn@gmail.com"` mas `email_verified: false` tentando alterar cores/logotipo -> `PERMISSION_DENIED`.
4. **PII Scraping (`/registrationRequests` list)**: Usuário não-admin executando `list` sem `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`.
5. **Foreign PII Read (`/users/other-uid` get)**: Usuário comum tentando ler perfil com e-mail de outro integrante -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery (`/projector/live`)**: Atualizar projeção enviando `updatedAt: new Date('2099-01-01')` em vez de `request.time` -> `PERMISSION_DENIED`.
7. **ID Poisoning (`/songs/../../../etc` ou 300 chars)**: Criar documento com ID inválido ou longo demais -> `PERMISSION_DENIED`.
8. **Value Poisoning (`/projector/live`)**: Atualizar `content` com string > 4000 caracteres ou tipo numérico -> `PERMISSION_DENIED`.
9. **Owner Spoofing (`/registrationRequests/req-1`)**: Criar solicitação informando `ownerId` diferente de `request.auth.uid` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation (`/songs/song-1`)**: Atualizar `createdAt` ou `ownerId` de música já existente -> `PERMISSION_DENIED`.
11. **Unauthenticated Projector Hijack (`/projector/live`)**: Visitante não autenticado tentando alterar o texto do telão da igreja -> `PERMISSION_DENIED`.
12. **Unbounded Array Bomb (`/masses/mass-1`)**: Inserir 500 itens no array `playlist` de uma celebração -> `PERMISSION_DENIED`.
