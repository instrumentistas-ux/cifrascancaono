import { INITIAL_PROJECTOR_STATE } from './seed-data';
import type { ProjectorState } from './types';
import { sanitizeHttpUrl } from './utils';

interface GlobalProjectorStore {
  state: ProjectorState;
}

const g = globalThis as typeof globalThis & { __harpaProjectorStore?: GlobalProjectorStore };

function getStore(): GlobalProjectorStore {
  if (!g.__harpaProjectorStore) {
    g.__harpaProjectorStore = {
      state: {
        ...INITIAL_PROJECTOR_STATE,
        updatedAt: 0,
      },
    };
  }
  return g.__harpaProjectorStore;
}

function clampString(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLength);
}

export function getServerProjectorState(): ProjectorState {
  return getStore().state;
}

export function updateServerProjectorState(input: Record<string, unknown>): ProjectorState {
  const store = getStore();
  const prev = store.state;

  const incomingUpdatedAt =
    typeof input.updatedAt === 'number' && Number.isFinite(input.updatedAt) ? input.updatedAt : 0;

  const nextUpdatedAt = Math.max(Date.now(), prev.updatedAt + 1, incomingUpdatedAt);

  const nextState: ProjectorState = {
    category: clampString(input.category, prev.category, 120),
    title: clampString(input.title, prev.title, 200),
    content: clampString(input.content, prev.content, 4000),
    imageUrl:
      typeof input.imageUrl === 'string'
        ? sanitizeHttpUrl(input.imageUrl.slice(0, 1000))
        : prev.imageUrl,
    pinImage: typeof input.pinImage === 'boolean' ? input.pinImage : prev.pinImage,
    fixedNotice: clampString(input.fixedNotice, prev.fixedNotice, 1000),
    freeNotice: clampString(input.freeNotice, prev.freeNotice, 2000),
    updatedAt: nextUpdatedAt,
  };

  store.state = nextState;
  return nextState;
}
