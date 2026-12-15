import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchRoadmap, fetchRoadmaps } from "../state/store";

/**
 * The student's currently active roadmap, loaded from the API (used by the dashboard panel).
 * All progress values come from the server; this hook only fetches and selects them.
 */
export default function useActiveRoadmap() {
  const dispatch = useDispatch();
  const { activeId, status, error, details, detailStatus, detailError } = useSelector((state) => state.roadmaps);

  useEffect(() => { dispatch(fetchRoadmaps()); }, [dispatch]);
  useEffect(() => { if (activeId) dispatch(fetchRoadmap(activeId)); }, [dispatch, activeId]);

  const roadmap = activeId ? details[activeId] ?? null : null;
  const failure = status === "failed" ? error : activeId && detailStatus[activeId] === "failed" ? detailError[activeId] : null;
  const retry = () => { dispatch(fetchRoadmaps()); if (activeId) dispatch(fetchRoadmap(activeId)); };
  return { roadmap, loading: !roadmap && !failure, error: failure, retry };
}
