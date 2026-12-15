import React from "react";
import Logo from "../components/Logo";
import Icon from "../components/Icon";
import ChoiceGroup from "../components/ChoiceGroup";
import { universities, branches, specializations, medicalCourses, studyYears } from "../data/projectData";
import { BRAND } from "../data/brand";

const fields = ["Engineering / Technology", "Medical / Healthcare", "Management / Commerce", "Arts / Humanities", "Science"];
const fieldIcons = {
  "Engineering / Technology": "chip", "Medical / Healthcare": "medical", "Management / Commerce": "commerce",
  "Arts / Humanities": "arts", Science: "science",
};

function Onboarding({ user, setUser, step, setStep, onDone, onBack }) {
  const isMedical = user.field === "Medical / Healthcare";

  const valid =
    step === 1
      ? user.name.trim()
      : step === 2
        ? user.field
        : step === 3
          ? user.university && user.year
          : isMedical
            ? user.medicalCourse
            : user.branch && user.specialization;

  const titles = [
    "Let’s start with you",
    "What are you studying?",
    "Tell us about your college",
    "Choose your learning track"
  ];

  const subtitles = [
    "A name makes the experience feel a little more personal.",
    "We’ll use this to tailor quests, roadmaps and recommendations.",
    "Your campus helps power university rankings and battles.",
    "Pick the path that matches what you want to build next."
  ];

  const stepNames = ["You", "Study", "College", "Track"];

  function previous() {
    if (step > 1) {
      setStep(step - 1);
      return;
    }

    onBack();
  }

  function next() {
    if (!valid) {
      return;
    }

    if (step < 4) {
      setStep(step + 1);
      return;
    }

    onDone();
  }

  const set = (key) => (value) => setUser({ ...user, [key]: value });

  return (
    <div className="onboard-v2">
      <div className="onboard-card-v2">
        <div className="onboard-top">
          <Logo tagline={false} />
          <div className="step-copy">
            <span>Profile setup</span>
            <b>Step {step} of 4</b>
          </div>
        </div>

        <ol className="stepper-v2" aria-label="Setup progress">
          {[1, 2, 3, 4].map((number) => (
            <li key={number} className={`${step >= number ? "on" : ""}${step === number ? " current" : ""}`} aria-current={step === number ? "step" : undefined}>
              <span>{step > number ? <Icon name="check" size={14} strokeWidth={3} /> : number}</span>
              <small>{stepNames[number - 1]}</small>
            </li>
          ))}
        </ol>

        <div className="onboard-heading">
          <h1>{titles[step - 1]}</h1>
          <p>{subtitles[step - 1]}</p>
        </div>

        <div className="onboard-form">
          {step === 1 && (
            <label className="form-field">
              <span>Your name</span>
              <input
                autoFocus
                value={user.name}
                onChange={(event) => setUser({ ...user, name: event.target.value })}
                onKeyDown={(event) => { if (event.key === "Enter") next(); }}
                placeholder="e.g. Sambhav Garg"
              />
              <small>We’ll use this to greet you inside {BRAND}.</small>
            </label>
          )}

          {step === 2 && (
            <ChoiceGroup
              label="Field of study" options={fields} icons={fieldIcons} value={user.field}
              onChange={(value) => value !== user.field && setUser({ ...user, field: value, branch: "", specialization: "", medicalCourse: "" })}
            />
          )}

          {step === 3 && (
            <div className="form-grid">
              <ChoiceGroup label="University" options={universities} value={user.university} onChange={set("university")} columns={1} scroll />
              <ChoiceGroup label="Year" options={studyYears} value={user.year} onChange={set("year")} columns={1} />
            </div>
          )}

          {step === 4 && isMedical && (
            <ChoiceGroup label="Course" options={medicalCourses} value={user.medicalCourse} onChange={set("medicalCourse")} columns={2} />
          )}

          {step === 4 && !isMedical && (
            <div className="form-grid">
              <ChoiceGroup label="Branch" options={branches} value={user.branch} onChange={set("branch")} columns={1} scroll />
              <ChoiceGroup label="Specialization" options={specializations} value={user.specialization} onChange={set("specialization")} columns={1} scroll />
            </div>
          )}
        </div>

        {!valid && (
          <small className="validation-note" role="status">
            Please complete this step to continue.
          </small>
        )}

        <div className="flow-actions onboard-flow">
          <button type="button" className="flow-arrow" aria-label="Previous page" title="Previous page" onClick={previous}>
            <Icon name="back" size={18} />
          </button>

          <div className="onboard-tip">You can change these details later.</div>

          <button
            type="button" className="flow-arrow primary" aria-label={step === 4 ? "Finish setup" : "Next page"}
            title={step === 4 ? "Finish setup" : "Next page"} onClick={next} disabled={!valid}
          >
            <Icon name={step === 4 ? "check" : "next"} size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default Onboarding;
