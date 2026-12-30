import { createLab } from "./architecture-lab";
import { awsScenarios } from "./aws-labs";
import { designScenarios } from "./system-design-labs";
import { systemsScenarios } from "./real-world-labs";
import { walkthrough } from "./kafka-simulation";
import type { LearningLesson } from "./learning-lessons";
import { additions } from "./additional-lessons";

const scenarios = [...awsScenarios, ...designScenarios, ...systemsScenarios];
export const architectureLabs = scenarios.map(createLab);
export const architectureLessons: LearningLesson[] = scenarios.map((s, i) => {
  const lab = architectureLabs[i];
  const original = additions.find((item) => item.id === s.id);
  const frames = walkthrough(lab).slice(1);
  const last = frames[frames.length - 1];
  return {
    id: s.id,
    title: s.title,
    section: s.section,
    group: s.group,
    subtitle: s.definition,
    related: s.related,
    visual: "network",
    actors: s.devices.map(([role, label, detail]) => ({ label, role, detail })),
    steps: frames.map(({ action, caption }) => ({ title: action, body: caption })),
    cues: frames.map(({ action, route }) => [route[0], route[route.length - 1], action]),
    analogy: s.analogy,
    internals: [
      [s.title, s.mechanism],
      ...(original?.internals ?? s.devices.map(([, name, info]): [string, string] => [name, info])),
    ],
    example: original?.example ?? [s.challenge, "Illustrative setup\n" + s.example, last.caption],
    summary: [["Key idea", s.definition], ["What changes", last.caption], ...(original?.summary ?? [])],
  };
});
