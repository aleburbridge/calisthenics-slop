import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Progression, ProgressionRecord, UserProgressionStatus, WorkoutLog } from './types';
import { FIX_APT_SERIES_ID } from './types';
import { useWorkoutDay } from './useWorkoutDay';
import { workoutDayNumber, workoutMonthStart } from './workoutDay';
import { guestUserId, readGuestData, updateGuestData, watchGuestData } from './guestStorage';
import { loadSessionLogs } from './recentSessions';
import { beginnerUnlocks, loggedBeginnerStandards, meetsBeginnerStandard, progressAfterWorkout, withUpdatedStatus } from './progressionStatus';
import guestProgressions from './guestProgressions.json';

interface AppState {
  user: User | null;
  isGuest: boolean;
  progressions: Progression[];
  progressionRecords: ProgressionRecord[];
  userStatuses: UserProgressionStatus[];
  logs: WorkoutLog[];
  workoutDay: Date;
  historyRevision: number;
  leaderboardRevision: number;
  isLoadingData: boolean;
  progressLoadFailed: boolean;
  isLoadingAuth: boolean;
  authError: string | null;
  signUpSuccess: boolean;
  justUnlocked: Progression | null;
}

type HistoryScope = { kind: 'all' } | { kind: 'progression'; progressionId: string };

interface AppActions {
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => Promise<void>;
  clearAuthError: () => void;
  loadLogs: (progressionId: string, month?: Date) => Promise<void>;
  deleteHistory: (scope: HistoryScope) => Promise<void>;
  refreshLeaderboard: () => void;
  saveWorkout: (progression: Progression, sets: number | null, reps: number | null, seconds: number | null, notes: string | null) => Promise<void>;
  dismissUnlocked: () => void;
  currentStep: (seriesId: number) => number;
  retryProgress: () => void;
  isMastered: (seriesId: number) => boolean;
  beginnerMetCount: (seriesId: number) => number;
  isBeginnerPhase: (p: Progression) => boolean;
  currentProgression: (seriesId: number) => Progression | undefined;
  progressionsFor: (seriesId: number) => Progression[];
}

const AppContext = createContext<AppState & AppActions>(null as never);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [cloudProgressions, setCloudProgressions] = useState<ProgressionRecord[]>([]);
  const [cloudStatuses, setCloudStatuses] = useState<UserProgressionStatus[]>([]);
  const [cloudEarned, setCloudEarned] = useState<string[]>([]);
  const [progressLoadFailed, setProgressLoadFailed] = useState(false);
  const [cloudLogs, setCloudLogs] = useState<WorkoutLog[]>([]);
  const workoutDay = useWorkoutDay();
  const [historyRevision, setHistoryRevision] = useState(0);
  const [leaderboardRevision, setLeaderboardRevision] = useState(0);
  const [guestData, setGuestData] = useState(readGuestData);
  const userId = user?.id;
  const isGuest = !user && guestData.active;
  const progressionRecords: ProgressionRecord[] = isGuest ? guestProgressions : cloudProgressions;
  const progressions = useMemo(() => progressionRecords.filter(
    (progression): progression is Progression => progression.step_number !== null,
  ), [progressionRecords]);
  const userStatuses = isGuest ? guestData.statuses : cloudStatuses;
  const earned = useMemo(() => {
    const logged = isGuest ? loggedBeginnerStandards(progressions, guestData.logs) : cloudEarned;
    return beginnerUnlocks(progressions, userStatuses, logged);
  }, [isGuest, progressions, userStatuses, cloudEarned, guestData.logs]);
  const logs = isGuest ? guestData.logs : cloudLogs;
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const isLoadingData = !!userId && loadedUserId !== userId;
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signUpSuccess, setSignUpSuccess] = useState(false);
  const [justUnlocked, setJustUnlocked] = useState<Progression | null>(null);

  // Keep a ref for statuses so gate logic uses fresh values without stale closures
  const statusesRef = useRef(userStatuses);
  statusesRef.current = userStatuses;
  const progressionsRef = useRef(progressions);
  progressionsRef.current = progressions;
  const logsRef = useRef(logs);
  logsRef.current = logs;
  const cloudUserIdRef = useRef(userId);
  cloudUserIdRef.current = userId;
  const latestLogRequest = useRef<{ userId: string; progressionId: string } | null>(null);
  const progressRevision = useRef(0);

  useEffect(() => watchGuestData(setGuestData), []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setIsLoadingAuth(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  const [retry, setRetry] = useState(0);
  const retryProgress = useCallback(() => setRetry(value => value + 1), []);

  useEffect(() => {
    setProgressLoadFailed(false);
    if (!userId) {
      setLoadedUserId(null);
      setCloudProgressions([]);
      setCloudStatuses([]);
      setCloudEarned([]);
      setCloudLogs([]);
      return;
    }

    let active = true;
    let pending = false;
    let loaded = false;
    const refresh = async () => {
      if (pending) return;
      pending = true;
      const revision = progressRevision.current;
      const [progs, statuses, logged] = await Promise.all([
        loaded ? null : supabase.from('progressions').select('*').order('series_id').order('step_number'),
        supabase.from('user_progression_status').select('*').eq('user_id', userId),
        supabase.from('logged_beginner_standards').select('progression_id').eq('user_id', userId),
      ]);
      pending = false;
      if (!active) return;
      // A save or reset may have finished while the request was in flight.
      if (revision !== progressRevision.current) {
        void refresh();
        return;
      }
      if (progs?.error || statuses.error || logged.error) {
        setProgressLoadFailed(true);
        return;
      }
      if (progs) setCloudProgressions(progs.data);
      setCloudStatuses(statuses.data);
      setCloudEarned(logged.data.map(row => row.progression_id));
      setProgressLoadFailed(false);
      setLoadedUserId(userId);
      if (loaded) setLeaderboardRevision(value => value + 1);
      loaded = true;
    };

    function onReturn() {
      if (document.visibilityState === 'visible') void refresh();
    }
    void refresh();
    window.addEventListener('focus', onReturn);
    window.addEventListener('online', onReturn);
    document.addEventListener('visibilitychange', onReturn);
    return () => {
      active = false;
      window.removeEventListener('focus', onReturn);
      window.removeEventListener('online', onReturn);
      document.removeEventListener('visibilitychange', onReturn);
    };
  }, [userId, retry]);

  const loadLogs = useCallback(async (progressionId: string, month?: Date) => {
    if (!userId) return;
    const request = { userId, progressionId };
    latestLogRequest.current = request;
    const { data: { user: u } } = await supabase.auth.getUser();
    if (u?.id !== userId || cloudUserIdRef.current !== userId || latestLogRequest.current !== request) return;
    setCloudLogs([]);
    const logs = await loadSessionLogs(async (offset, size) => {
      if (cloudUserIdRef.current !== userId || latestLogRequest.current !== request) return null;
      const query = supabase
        .from('workout_logs')
        .select('*')
        .eq('user_id', u.id)
        .eq('progression_id', progressionId);
      if (month) {
        const start = workoutMonthStart(month.getFullYear(), month.getMonth());
        const end = workoutMonthStart(month.getFullYear(), month.getMonth() + 1);
        query.gte('logged_at', start.toISOString()).lt('logged_at', end.toISOString());
      }
      const { data } = await query
        .order('logged_at', { ascending: false })
        .order('id', { ascending: false })
        .range(offset, offset + size - 1);
      return data;
    }, month ? 'month' : 'recent');
    if (cloudUserIdRef.current === userId && latestLogRequest.current === request) setCloudLogs(logs);
  }, [userId]);

  const deleteHistory = useCallback(async (scope: HistoryScope) => {
    if (scope.kind === 'progression' && !progressionRecords.some(progression => progression.id === scope.progressionId)) {
      throw new Error('Choose an available exercise progression.');
    }
    const matchesProgression = (progressionId: string) => scope.kind === 'all' || progressionId === scope.progressionId;

    if (isGuest) {
      const updated = await updateGuestData(data => {
        if (!data.active) throw new Error('Your guest session ended.');
        if (scope.kind === 'all') return { ...data, logs: [], statuses: [] };
        return { ...data, logs: data.logs.filter(log => !matchesProgression(log.progression_id)) };
      });
      setGuestData(updated);
      if (scope.kind === 'all') setJustUnlocked(null);
      return;
    }

    if (!userId || cloudUserIdRef.current !== userId) throw new Error('Sign in to delete your workout history.');
    if (scope.kind === 'all') {
      const { data: resetStatuses, error } = await supabase.from('user_progression_status')
        .update({ current_step: 1, beginner_done: false, unlocked_at: new Date().toISOString() })
        .eq('user_id', userId)
        .select('*');
      if (error) throw new Error(error.message);

      if (cloudUserIdRef.current !== userId) throw new Error('Your session changed. Sign in again to finish clearing your history.');
      progressRevision.current += 1;
      setCloudStatuses(resetStatuses ?? []);
      setJustUnlocked(null);
    }

    const query = supabase.from('workout_logs').delete().eq('user_id', userId);
    const { error } = await (scope.kind === 'all' ? query : query.eq('progression_id', scope.progressionId));
    if (error) {
      throw new Error(scope.kind === 'all'
        ? 'Progression unlocks were reset. Try again to finish clearing your workout history.'
        : error.message);
    }

    progressRevision.current += 1;
    setCloudEarned(previous => previous.filter(id => !matchesProgression(id)));
    const request = latestLogRequest.current;
    if (request?.userId === userId && matchesProgression(request.progressionId)) {
      latestLogRequest.current = null;
    }
    setCloudLogs(previous => previous.filter(log => log.user_id !== userId || !matchesProgression(log.progression_id)));
    setHistoryRevision(revision => revision + 1);
  }, [isGuest, progressionRecords, userId]);

  // ── Helpers ────────────────────────────────────────────────────

  const statusFor = useCallback((seriesId: number) =>
    statusesRef.current.find(s => s.series_id === seriesId), []);

  const currentStep = useCallback((seriesId: number) => {
    if (seriesId === FIX_APT_SERIES_ID) return (workoutDayNumber(workoutDay) % 2) + 1;
    return statusFor(seriesId)?.current_step ?? 0;
  }, [statusFor, workoutDay]);

  const isMastered = useCallback((seriesId: number) =>
    (statusFor(seriesId)?.current_step ?? 0) >= 11, [statusFor]);

  const beginnerMetCount = useCallback((seriesId: number) =>
    progressions.filter(p => p.series_id === seriesId && earned.has(p.id)).length, [progressions, earned]);

  const isBeginnerPhase = useCallback((p: Progression) =>
    p.series_id !== FIX_APT_SERIES_ID && !earned.has(p.id), [earned]);

  const currentProgression = useCallback((seriesId: number) => {
    const step = Math.min(currentStep(seriesId), 10);
    const ps = progressionsRef.current.filter(p => p.series_id === seriesId).sort((a, b) => a.step_number - b.step_number);
    if (step === 0) return ps[0];
    return ps.find(p => p.step_number === step);
  }, [currentStep]);

  const progressionsFor = useCallback((seriesId: number) =>
    progressionsRef.current.filter(p => p.series_id === seriesId).sort((a, b) => a.step_number - b.step_number),
  []);

  const notifyUnlocked = useCallback((progression: Progression, step: number) => {
    if (step === progression.step_number) return;
    const next = progressionsRef.current.find(
      p => p.series_id === progression.series_id && p.step_number === step,
    );
    if (next && !earned.has(next.id)) setJustUnlocked(next);
  }, [earned]);

  const saveWorkout = useCallback(async (
    progression: Progression,
    sets: number | null,
    reps: number | null,
    seconds: number | null,
    notes: string | null,
  ) => {
    const entry = {
      progression_id: progression.id,
      sets_completed: sets,
      reps_completed: reps,
      seconds_completed: seconds,
      notes: notes || null,
    };

    if (isGuest) {
      const workout: WorkoutLog = {
        ...entry,
        id: crypto.randomUUID(),
        user_id: guestUserId,
        logged_at: new Date().toISOString(),
      };
      let nextStep: number | undefined;
      const updated = await updateGuestData(data => {
        if (!data.active) throw new Error('Your guest session ended. Continue as guest to log this workout.');
        const logs = [workout, ...data.logs];
        const status = data.statuses.find(status => status.series_id === progression.series_id);
        const progress = progressAfterWorkout(progression, status, logs, new Date(workout.logged_at));
        if (!progress) return { ...data, logs };
        nextStep = progress.current_step;
        const statuses = withUpdatedStatus(data.statuses, workout, progression.series_id, progress);
        return { ...data, logs, statuses };
      });
      setGuestData(updated);
      if (nextStep !== undefined) notifyUnlocked(progression, nextStep);
      else if (isBeginnerPhase(progression) && meetsBeginnerStandard(progression, workout)) {
        setJustUnlocked(progression);
      }
      return;
    }

    const { data: { user: u } } = await supabase.auth.getUser();
    if (!u) throw new Error('Not authenticated');

    const { data: savedLog, error: logErr } = await supabase
      .from('workout_logs')
      .insert({ ...entry, user_id: u.id })
      .select()
      .single();
    if (logErr) throw logErr;

    if (cloudUserIdRef.current !== u.id) return;
    progressRevision.current += 1;
    setCloudLogs(prev => [savedLog, ...prev]);
    if (isBeginnerPhase(progression) && meetsBeginnerStandard(progression, savedLog)) {
      setCloudEarned(previous => [...previous, progression.id]);
      if (progression.step_number > Math.max(1, currentStep(progression.series_id))) {
        setJustUnlocked(progression);
      }
    }
    try {
      const status = statusesRef.current.find(status => status.series_id === progression.series_id);
      const progress = progressAfterWorkout(progression, status, [savedLog, ...logsRef.current], new Date(savedLog.logged_at));
      if (!progress) return;

      // Don't overwrite a step that changed on another device while this tab was open.
      const table = supabase.from('user_progression_status');
      const write = status
        ? table.update(progress).eq('user_id', u.id).eq('series_id', progression.series_id)
            .eq('current_step', status.current_step).eq('beginner_done', status.beginner_done)
        : table.insert({ user_id: u.id, series_id: progression.series_id, ...progress });
      const { data: updated, error } = await write.select().single();
      if (cloudUserIdRef.current !== u.id) return;
      if (error) {
        retryProgress();
        throw new Error('Workout saved, but your current step couldn’t be updated.');
      }
      progressRevision.current += 1;
      setCloudStatuses(prev => [...prev.filter(s => s.series_id !== progression.series_id), updated]);
      notifyUnlocked(progression, progress.current_step);
    } finally {
      setHistoryRevision(revision => revision + 1);
    }
  }, [isGuest, notifyUnlocked, currentStep, isBeginnerPhase, retryProgress]);

  // ── Auth ───────────────────────────────────────────────────────

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setSignUpSuccess(false);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    setSignUpSuccess(false);
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) setAuthError(error.message);
    else if (!data.session) setSignUpSuccess(true);
  }, []);

  const continueAsGuest = useCallback(async () => {
    setAuthError(null);
    setSignUpSuccess(false);
    try {
      setGuestData(await updateGuestData(data => ({ ...data, active: true })));
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Couldn’t start a guest session.');
    }
  }, []);

  const signOut = useCallback(async () => {
    if (isGuest) {
      setGuestData(await updateGuestData(data => ({ ...data, active: false })));
      setJustUnlocked(null);
      return;
    }

    await supabase.auth.signOut();
    setCloudStatuses([]);
    setCloudProgressions([]);
    setCloudLogs([]);
  }, [isGuest]);

  const clearAuthError = useCallback(() => setAuthError(null), []);
  const dismissUnlocked = useCallback(() => setJustUnlocked(null), []);
  const refreshLeaderboard = useCallback(() => setLeaderboardRevision(revision => revision + 1), []);

  return (
    <AppContext.Provider value={{
      user, isGuest, progressions, progressionRecords, userStatuses, logs, workoutDay, historyRevision, leaderboardRevision, isLoadingData, progressLoadFailed, isLoadingAuth, authError, signUpSuccess, justUnlocked,
      signIn, signUp, signOut, continueAsGuest, clearAuthError, loadLogs, deleteHistory, refreshLeaderboard, saveWorkout, dismissUnlocked,
      currentStep, retryProgress, isMastered, beginnerMetCount, isBeginnerPhase, currentProgression, progressionsFor,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
