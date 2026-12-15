import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchRewards, redeemReward } from "../state/store";
import useProgress from "../hooks/useProgress";
import Badge from "../components/Badge";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import PageHeader from "../components/PageHeader";
import ProgressBar from "../components/ProgressBar";

/** A fresh id per click lets the server ignore double clicks and network retries instead of charging twice. */
const newRequestId = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

function Rewards() {
  const dispatch = useDispatch();
  const { coins } = useProgress();
  const { items: rewards, status, error } = useSelector((state) => state.progress.rewards);
  const [message, setMessage] = useState(null);
  const [pendingId, setPendingId] = useState(null);

  useEffect(() => { dispatch(fetchRewards()); }, [dispatch]);

  async function redeem(reward) {
    if (pendingId) return;
    setPendingId(reward.id);
    setMessage(null);
    try {
      await dispatch(redeemReward({ rewardId: reward.id, requestId: newRequestId() })).unwrap();
      setMessage({ text: `${reward.name} redeemed successfully!`, tone: "success" });
    } catch (failure) {
      setMessage({ text: failure.message, tone: "warn" });
      if (failure.code === "INSUFFICIENT_COINS") dispatch(fetchRewards()); // balance changed elsewhere: resync
    } finally {
      setPendingId(null);
    }
  }

  if (!rewards.length) {
    return (
      <div className="page-panel">
        <PageHeader title="Rewards Store" description="Turn your learning streak into things you actually want." />
        {status === "failed"
          ? <LoadError message={error?.message || "Couldn't load the rewards store."} onRetry={() => dispatch(fetchRewards())} />
          : <EmptyState icon="gift" title="Loading rewards…" description="Fetching the store from the server." />}
      </div>
    );
  }

  const affordable = rewards.filter((reward) => coins >= reward.cost).length;

  return (
    <div className="page-panel">
      <PageHeader title="Rewards Store" description="Turn your learning streak into things you actually want." />
      <div className="balance-card">
        <span className="balance-icon"><Icon name="coins" size={24} /></span>
        <div><small>Coin balance</small><strong>{coins.toLocaleString()}</strong></div>
        <p>You can redeem <b>{affordable}</b> of {rewards.length} rewards right now.</p>
      </div>
      {message && <p className={`action-feedback is-${message.tone}`} role="status"><Icon name={message.tone === "success" ? "done" : "coins"} size={16} />{message.text}</p>}
      <div className="reward-grid">
        {rewards.map((reward) => {
          const count = reward.redeemedCount;
          const short = coins < reward.cost;
          const busy = pendingId === reward.id;
          return (
            <article className="reward-card" key={reward.id}>
              <div className="reward-top">
                <span className="reward-icon"><Icon name={reward.icon} size={22} /></span>
                {count > 0 && <Badge tone="mint" icon="check">Redeemed ×{count}</Badge>}
              </div>
              <h3>{reward.name}</h3>
              <p>Redeem with learning coins</p>
              <b className="reward-cost"><Icon name="coins" size={15} />{reward.cost.toLocaleString()} coins</b>
              {short && (
                <div className="reward-gap">
                  <ProgressBar value={(coins / reward.cost) * 100} size="sm" tone="gold" label={`Coins toward ${reward.name}`} />
                  <small>{(reward.cost - coins).toLocaleString()} more coins needed</small>
                </div>
              )}
              <Button className="full" disabled={short || Boolean(pendingId)} onClick={() => redeem(reward)}>
                {busy ? "Redeeming…" : count > 0 && !short ? "Redeem another" : short ? "Not enough coins" : "Redeem"}
              </Button>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default Rewards;
