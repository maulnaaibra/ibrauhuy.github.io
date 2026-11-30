import type { CommunityLearner } from './publicShowcase';

export const ASTRA_BASE_URL = 'https://astra.philiaspace.my.id';
export const ASTRA_LEADERBOARD_URL = 'https://astra.philiaspace.my.id/leaderboard';
export const ASTRA_DISCORD_AUTH_URL =
  'https://astra.philiaspace.my.id/auth/discord?next=%2Fleaderboard';

export type AstraLeaderboardCategory =
  | 'jlpt_exam'
  | 'this_week'
  | 'known_cards';

export type AstraJlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export const ASTRA_JLPT_LEVELS: AstraJlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];

export interface AstraExamEntry {
  id: string;
  name: string;
  discordHandle?: string;
  avatarUrl?: string | null;
  level: AstraJlptLevel;
  correctCount: number;
  totalQuestions: number;
  percentage: number;
  durationText: string;
  durationSeconds: number;
  examDate: string;
  linkedUsername?: string | null;
  linkedUserId?: string | null;
  isCurrentUser?: boolean;
  source: 'astra_philiaspace' | 'linked_account';
}

export interface AstraWeeklyEntry {
  id: string;
  name: string;
  discordHandle?: string;
  avatarUrl?: string | null;
  minutesThisWeek: number;
  sessionsThisWeek: number;
  examAttemptsThisWeek: number;
  jlptLevel: string;
  linkedUsername?: string | null;
  linkedUserId?: string | null;
  isCurrentUser?: boolean;
  source: 'astra_philiaspace' | 'linked_account';
}

export interface AstraKnownCardsEntry {
  id: string;
  name: string;
  discordHandle?: string;
  avatarUrl?: string | null;
  knownCards: number;
  jlptLevel: string;
  linkedUsername?: string | null;
  linkedUserId?: string | null;
  isCurrentUser?: boolean;
  source: 'astra_philiaspace' | 'linked_account';
}

export interface AstraSyncStore {
  updatedAt: string;
  examsByLevel: Partial<Record<AstraJlptLevel, AstraExamEntry[]>>;
  weeklyEntries: AstraWeeklyEntry[];
  knownCardsEntries: AstraKnownCardsEntry[];
}

export const ASTRA_SYNC_STORAGE_KEY = 'immersion_astra_leaderboard_sync_v1';

/** Snapshot observed from https://astra.philiaspace.my.id/leaderboard (JLPT exam -> N4). */
export const BASELINE_ASTRA_N4_EXAMS: AstraExamEntry[] = [
  {
    id: 'astra-n4-1',
    name: '常に一歩一歩',
    level: 'N4',
    correctCount: 47,
    totalQuestions: 75,
    percentage: 63,
    durationText: '1:28:36',
    durationSeconds: 5316,
    examDate: '2026-11-29',
    source: 'astra_philiaspace',
  },
  {
    id: 'astra-n4-2',
    name: 'ソニセ🍉10969',
    level: 'N4',
    correctCount: 45,
    totalQuestions: 75,
    percentage: 60,
    durationText: '50:29',
    durationSeconds: 3029,
    examDate: '2026-11-30',
    source: 'astra_philiaspace',
  },
  {
    id: 'astra-n4-3',
    name: 'Ereis',
    level: 'N4',
    correctCount: 44,
    totalQuestions: 75,
    percentage: 59,
    durationText: '1:07:32',
    durationSeconds: 4052,
    examDate: '2026-11-29',
    source: 'astra_philiaspace',
  },
  {
    id: 'astra-n4-4',
    name: 'ウィクちゃん',
    level: 'N4',
    correctCount: 23,
    totalQuestions: 78,
    percentage: 29,
    durationText: '9:41',
    durationSeconds: 581,
    examDate: '2026-11-28',
    source: 'astra_philiaspace',
  },
  {
    id: 'astra-n4-5',
    name: 'Raychi',
    level: 'N4',
    correctCount: 1,
    totalQuestions: 76,
    percentage: 1,
    durationText: '0:10',
    durationSeconds: 10,
    examDate: '2026-11-28',
    source: 'astra_philiaspace',
  },
];

export function parseDurationToSeconds(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  const parts = cleaned.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0];
  }
  return 0;
}

export function loadAstraSyncStore(): AstraSyncStore {
  try {
    const raw = localStorage.getItem(ASTRA_SYNC_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AstraSyncStore>;
      return {
        updatedAt: parsed.updatedAt || '',
        examsByLevel: parsed.examsByLevel ?? {},
        weeklyEntries: Array.isArray(parsed.weeklyEntries)
          ? parsed.weeklyEntries
          : [],
        knownCardsEntries: Array.isArray(parsed.knownCardsEntries)
          ? parsed.knownCardsEntries
          : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    updatedAt: '',
    examsByLevel: {},
    weeklyEntries: [],
    knownCardsEntries: [],
  };
}

export function saveAstraSyncStore(store: AstraSyncStore): void {
  try {
    localStorage.setItem(ASTRA_SYNC_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage errors
  }
}

export function clearAstraSyncStore(): void {
  try {
    localStorage.removeItem(ASTRA_SYNC_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function stripHtmlTags(raw: string): string {
  if (!/<[a-z][\s\S]*>/i.test(raw)) return raw;
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, '\n')
    .replace(/<style[\s\S]*?<\/style>/gi, '\n')
    .replace(/<\/(div|li|tr|p|h[1-6]|section|article)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&middot;|&#183;|·/g, ' · ')
    .replace(/&nbsp;/gi, ' ');
}

/**
 * Parses text or HTML copied directly from https://astra.philiaspace.my.id/leaderboard
 * for JLPT exam, This week, or Known cards tabs.
 */
export function parseAstraLeaderboardPaste(
  rawInput: string,
  category: AstraLeaderboardCategory,
  level: AstraJlptLevel
): {
  exams: AstraExamEntry[];
  weekly: AstraWeeklyEntry[];
  knownCards: AstraKnownCardsEntry[];
} {
  const plain = stripHtmlTags(rawInput)
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  if (category === 'jlpt_exam') {
    const exams: AstraExamEntry[] = [];
    const statRe =
      /(\d+)\s*\/\s*(\d+)\s*(?:right|benar|correct)?\s*[·•-]\s*(\d+:\d{2}(?::\d{2})?)\s*[·•-]\s*(\d{4}-\d{2}-\d{2})/i;
    const pctRe = /(\d{1,3})\s*%/;

    for (let i = 0; i < plain.length; i++) {
      const m = plain[i].match(statRe);
      if (!m) continue;
      const correctCount = Math.max(0, Number(m[1]) || 0);
      const totalQuestions = Math.max(1, Number(m[2]) || 1);
      const durationText = m[3];
      const examDate = m[4];

      // Look back 1-2 lines for display name (skipping bare rank numbers like "1", "2")
      let candidateName = '';
      for (let back = 1; back <= 2 && i - back >= 0; back++) {
        const line = plain[i - back];
        if (/^#?\d+$/.test(line) || pctRe.test(line) || statRe.test(line)) {
          continue;
        }
        candidateName = line.replace(/^#?\d+\s+/, '').trim();
        if (candidateName) break;
      }
      if (!candidateName) continue;

      let pct = Math.round((correctCount / totalQuestions) * 100);
      const pctMatch =
        plain[i].match(pctRe) ||
        (i + 1 < plain.length ? plain[i + 1].match(pctRe) : null);
      if (pctMatch) {
        pct = Math.min(100, Math.max(0, Number(pctMatch[1]) || pct));
      }

      exams.push({
        id: `astra-sync-${level}-${exams.length + 1}-${candidateName.slice(0, 16)}`,
        name: candidateName.slice(0, 80),
        level,
        correctCount,
        totalQuestions,
        percentage: pct,
        durationText,
        durationSeconds: parseDurationToSeconds(durationText),
        examDate,
        source: 'astra_philiaspace',
      });
    }
    return { exams, weekly: [], knownCards: [] };
  }

  if (category === 'known_cards') {
    const knownCards: AstraKnownCardsEntry[] = [];
    const cardsRe = /^([\d.,]+)\s*(?:cards?|kartu|known)?$/i;
    for (let i = 0; i < plain.length; i++) {
      const inline = plain[i].match(/^(.+?)\s+([\d.,]+)\s*(?:cards?|kartu)$/i);
      if (inline) {
        const num = Number(inline[2].replace(/[.,]/g, ''));
        if (Number.isFinite(num) && num > 0) {
          knownCards.push({
            id: `astra-cards-${knownCards.length + 1}`,
            name: inline[1].replace(/^#?\d+\s+/, '').trim(),
            knownCards: num,
            jlptLevel: level,
            source: 'astra_philiaspace',
          });
        }
        continue;
      }
      const m = plain[i].match(cardsRe);
      if (m && i > 0) {
        const prev = plain[i - 1].replace(/^#?\d+\s+/, '').trim();
        const num = Number(m[1].replace(/[.,]/g, ''));
        if (prev && !/^\d+$/.test(prev) && Number.isFinite(num) && num > 0) {
          knownCards.push({
            id: `astra-cards-${knownCards.length + 1}`,
            name: prev,
            knownCards: num,
            jlptLevel: level,
            source: 'astra_philiaspace',
          });
        }
      }
    }
    return { exams: [], weekly: [], knownCards };
  }

  // this_week
  const weekly: AstraWeeklyEntry[] = [];
  for (let i = 0; i < plain.length; i++) {
    const minsMatch = plain[i].match(
      /(\d+)\s*(?:min|mnt|minutes?|menit)/i
    );
    const hoursMatch = plain[i].match(/(\d+(?:[.,]\d+)?)\s*(?:h|hrs?|hours?|jam)/i);
    if (!minsMatch && !hoursMatch) continue;
    const mins = minsMatch
      ? Number(minsMatch[1])
      : Math.round(Number((hoursMatch?.[1] || '0').replace(',', '.')) * 60);
    if (!Number.isFinite(mins) || mins <= 0) continue;

    let name = plain[i]
      .replace(/(\d+)\s*(?:min|mnt|minutes?|menit).*/i, '')
      .replace(/(\d+(?:[.,]\d+)?)\s*(?:h|hrs?|hours?|jam).*/i, '')
      .replace(/^#?\d+\s+/, '')
      .trim();
    if (!name && i > 0) {
      const prev = plain[i - 1].replace(/^#?\d+\s+/, '').trim();
      if (prev && !/^#?\d+$/.test(prev)) {
        name = prev;
      }
    }
    if (!name) continue;
    weekly.push({
      id: `astra-week-${weekly.length + 1}`,
      name,
      minutesThisWeek: mins,
      sessionsThisWeek: 1,
      examAttemptsThisWeek: 0,
      jlptLevel: level,
      source: 'astra_philiaspace',
    });
  }
  return { exams: [], weekly, knownCards: [] };
}

function normalizeMatchKey(val?: string | null): string {
  return (val || '')
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[^a-z0-9_.\u3040-\u30ff\u4e00-\u9faf]/g, '');
}

function findMatchingImmersionMember(
  entryName: string,
  entryDiscord: string | undefined,
  communityUsers: CommunityLearner[]
): CommunityLearner | undefined {
  const keys = [normalizeMatchKey(entryName), normalizeMatchKey(entryDiscord)].filter(
    Boolean
  );
  if (keys.length === 0) return undefined;

  return communityUsers.find((u) => {
    const candidates = [
      normalizeMatchKey(u.username),
      normalizeMatchKey(u.name),
      normalizeMatchKey(u.discordHandle),
      normalizeMatchKey(u.astraDisplayName),
    ].filter(Boolean);
    return candidates.some((c) => keys.includes(c));
  });
}

function getLast7DaysMinutes(member: CommunityLearner): {
  minutes: number;
  sessions: number;
} {
  const recent = member.snapshot?.recentLogs ?? [];
  if (recent.length === 0) {
    return { minutes: 0, sessions: 0 };
  }
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  const cutoffStr = cutoff.toISOString().slice(0, 10);

  let minutes = 0;
  let sessions = 0;
  for (const log of recent) {
    if (log.logged_date >= cutoffStr) {
      minutes += Math.max(0, Number(log.duration_minutes) || 0);
      sessions += 1;
    }
  }
  return { minutes, sessions };
}

export function buildUnifiedAstraData(
  communityUsers: CommunityLearner[],
  localSync?: AstraSyncStore
): {
  examsByLevel: Record<AstraJlptLevel, AstraExamEntry[]>;
  weekly: AstraWeeklyEntry[];
  knownCards: AstraKnownCardsEntry[];
} {
  const sync = localSync ?? { updatedAt: '', examsByLevel: {}, weeklyEntries: [], knownCardsEntries: [] };

  const examsByLevel: Record<AstraJlptLevel, AstraExamEntry[]> = {
    N5: [],
    N4: [],
    N3: [],
    N2: [],
    N1: [],
  };

  for (const level of ASTRA_JLPT_LEVELS) {
    const rawList: AstraExamEntry[] =
      sync.examsByLevel?.[level] && sync.examsByLevel[level]!.length > 0
        ? sync.examsByLevel[level]!
        : level === 'N4'
          ? BASELINE_ASTRA_N4_EXAMS
          : [];

    const enriched: AstraExamEntry[] = rawList.map((entry) => {
      const match = findMatchingImmersionMember(
        entry.name,
        entry.discordHandle,
        communityUsers
      );
      return {
        ...entry,
        avatarUrl: match?.avatarUrl ?? entry.avatarUrl ?? null,
        discordHandle: match?.discordHandle ?? entry.discordHandle,
        linkedUsername: match?.username ?? entry.linkedUsername ?? null,
        linkedUserId: match?.id ?? entry.linkedUserId ?? null,
        isCurrentUser: Boolean(match?.isSelf),
      };
    });

    // Also include ImmersionTrack users who connected an astraJLPT exam score at this level
    for (const member of communityUsers) {
      const exam = member.astraExam;
      if (!exam || exam.level !== level) continue;
      const alreadyIncluded = enriched.some(
        (e) =>
          e.linkedUserId === member.id ||
          (member.astraDisplayName &&
            normalizeMatchKey(e.name) ===
              normalizeMatchKey(member.astraDisplayName))
      );
      if (alreadyIncluded) continue;
      enriched.push({
        id: `linked-exam-${member.id}-${level}`,
        name: member.astraDisplayName || member.name,
        discordHandle: member.discordHandle || undefined,
        avatarUrl: member.avatarUrl,
        level,
        correctCount: exam.correct,
        totalQuestions: exam.total,
        percentage: exam.percentage,
        durationText: exam.durationText,
        durationSeconds: parseDurationToSeconds(exam.durationText),
        examDate: exam.date,
        linkedUsername: member.username,
        linkedUserId: member.id,
        isCurrentUser: Boolean(member.isSelf),
        source: 'linked_account',
      });
    }

    enriched.sort(
      (a, b) =>
        b.percentage - a.percentage ||
        b.correctCount - a.correctCount ||
        a.durationSeconds - b.durationSeconds
    );
    examsByLevel[level] = enriched;
  }

  // Known cards: merge synced astraJLPT card entries + real ImmersionTrack user cards
  const knownCardsMap = new Map<string, AstraKnownCardsEntry>();
  for (const item of sync.knownCardsEntries ?? []) {
    const match = findMatchingImmersionMember(
      item.name,
      item.discordHandle,
      communityUsers
    );
    const key = match ? `user:${match.id}` : `astra:${normalizeMatchKey(item.name)}`;
    knownCardsMap.set(key, {
      ...item,
      avatarUrl: match?.avatarUrl ?? item.avatarUrl ?? null,
      discordHandle: match?.discordHandle ?? item.discordHandle,
      linkedUsername: match?.username ?? item.linkedUsername ?? null,
      linkedUserId: match?.id ?? item.linkedUserId ?? null,
      isCurrentUser: Boolean(match?.isSelf),
    });
  }

  for (const member of communityUsers) {
    const cards = Math.max(0, Number(member.totalCards) || 0);
    if (cards <= 0 && !member.discordHandle) continue;
    const key = `user:${member.id}`;
    const existing = knownCardsMap.get(key);
    knownCardsMap.set(key, {
      id: existing?.id ?? `linked-cards-${member.id}`,
      name: member.astraDisplayName || member.name,
      discordHandle: member.discordHandle || existing?.discordHandle,
      avatarUrl: member.avatarUrl,
      knownCards: Math.max(cards, existing?.knownCards ?? 0),
      jlptLevel: member.stageCode || member.jlptTarget || 'N5',
      linkedUsername: member.username,
      linkedUserId: member.id,
      isCurrentUser: Boolean(member.isSelf),
      source: existing ? existing.source : 'linked_account',
    });
  }

  const knownCards = [...knownCardsMap.values()].sort(
    (a, b) => b.knownCards - a.knownCards
  );

  // This week: merge synced astraJLPT weekly entries + ImmersionTrack 7-day / active users
  const weeklyMap = new Map<string, AstraWeeklyEntry>();
  for (const item of sync.weeklyEntries ?? []) {
    const match = findMatchingImmersionMember(
      item.name,
      item.discordHandle,
      communityUsers
    );
    const key = match ? `user:${match.id}` : `astra:${normalizeMatchKey(item.name)}`;
    weeklyMap.set(key, {
      ...item,
      avatarUrl: match?.avatarUrl ?? item.avatarUrl ?? null,
      discordHandle: match?.discordHandle ?? item.discordHandle,
      linkedUsername: match?.username ?? item.linkedUsername ?? null,
      linkedUserId: match?.id ?? item.linkedUserId ?? null,
      isCurrentUser: Boolean(match?.isSelf),
    });
  }

  for (const member of communityUsers) {
    const { minutes, sessions } = getLast7DaysMinutes(member);
    const fallbackMinutes =
      minutes > 0 ? minutes : Math.max(0, Math.round(member.totalMinutes ?? 0));
    const fallbackSessions =
      sessions > 0 ? sessions : Math.max(0, Number(member.totalSessions) || 0);
    if (fallbackMinutes <= 0 && !member.discordHandle) continue;

    const key = `user:${member.id}`;
    const existing = weeklyMap.get(key);
    weeklyMap.set(key, {
      id: existing?.id ?? `linked-week-${member.id}`,
      name: member.astraDisplayName || member.name,
      discordHandle: member.discordHandle || existing?.discordHandle,
      avatarUrl: member.avatarUrl,
      minutesThisWeek: Math.max(fallbackMinutes, existing?.minutesThisWeek ?? 0),
      sessionsThisWeek: Math.max(
        fallbackSessions,
        existing?.sessionsThisWeek ?? 0
      ),
      examAttemptsThisWeek:
        (existing?.examAttemptsThisWeek ?? 0) + (member.astraExam ? 1 : 0),
      jlptLevel: member.stageCode || member.jlptTarget || 'N5',
      linkedUsername: member.username,
      linkedUserId: member.id,
      isCurrentUser: Boolean(member.isSelf),
      source: existing ? existing.source : 'linked_account',
    });
  }

  const weekly = [...weeklyMap.values()].sort(
    (a, b) =>
      b.minutesThisWeek - a.minutesThisWeek ||
      b.sessionsThisWeek - a.sessionsThisWeek
  );

  return {
    examsByLevel,
    weekly,
    knownCards,
  };
}
