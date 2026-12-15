import { useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchActivities, fetchProgress } from "../state/store";

/**
 * The student's XP, level, rank, coins and weekly activity, exactly as the API returned them.
 * Nothing here is calculated in the browser: `ready` is false until the first response arrives.
 */
export default function useProgress() {
  const dispatch = useDispatch();
  const { data, status, error, activities, activitiesStatus, activitiesError } = useSelector((state) => state.progress);

  const completed = useMemo(() => new Set(data?.completedActivities ?? []), [data]);

  const reload = useCallback(() => {
    dispatch(fetchProgress());
    dispatch(fetchActivities());
  }, [dispatch]);

  return {
    ready: Boolean(data),
    loading: !data && (status === "idle" || status === "loading"),
    error: status === "failed" ? error : activitiesStatus === "failed" ? activitiesError : null,
    reload,
    xp: data?.xp ?? 0,
    coins: data?.coins ?? 0,
    level: data?.level ?? null,
    rank: data?.rank ?? null,
    levelProgress: data?.progress ?? null,   // { start, end, into, span, remaining, percent }
    ranks: data?.ranks ?? [],
    weekly: data?.weekly ?? [],
    xpThisWeek: data?.xpThisWeek ?? 0,
    streak: data?.streak ?? 0,
    questsCompleted: data?.questsCompleted ?? 0,
    questsThisWeek: data?.questsThisWeek ?? 0,
    completed,
    recent: data?.recent ?? [],
    activities,
  };
}
