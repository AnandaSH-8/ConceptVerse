import type { Kind, Lab, State, Station } from "./kafka-simulation";

type Device = [kind: Kind, name: string, info: string];
type Reading = string | [value: string, count: number, tone?: Station["tone"]];
type Observation = [caption: string, route: number[], ...readings: Reading[]];
type Setting = [label: string, ...choices: string[]];

export type Scenario = {
  id: string;
  section: "AWS" | "System Design" | "Real-World Systems";
  title: string;
  group: string;
  definition: string;
  challenge: string;
  analogy: string;
  mechanism: string;
  example: string;
  devices: Device[];
  settings: Record<string, Setting>;
  // Each preset changes only the named inputs. Experiment can mix them freely.
  steps: [string, State][];
  observe: (inputs: State) => Observation;
  related?: string[];
};

export function createLab(scenario: Scenario): Lab {
  const { id, title, devices, steps, settings, observe, challenge } = scenario;
  const start = Object.fromEntries(Object.keys(settings).map((key) => [key, 0]));
  const controls = Object.entries(settings).map(([key, [label, ...choices]]) => ({ key, label, choices }));
  function update(state: State, changes: State): [State, string, ...number[]] {
    const [caption, route] = observe({ ...state, ...changes });
    return [changes, caption, ...route];
  }
  return {
    id,
    title,
    start,
    controls,
    intro: observe(start)[0],
    initialRoute: observe(start)[1],
    challenge,
    guide: steps.map(([name]) => name),
    actions(state) {
      const actions: ReturnType<Lab["actions"]> = {};
      for (const [name, changes] of steps) actions[name] = update(state, changes);
      for (const { key, label, choices } of controls) {
        choices.forEach((choice, i) => {
          actions[label + " · " + choice] = update(state, { [key]: i });
        });
      }
      return actions;
    },
    view(state) {
      const [caption, , ...values] = observe(state);
      return devices.map(([kind, name, detail], i) => {
        const reading = values[i];
        const [value, count, tone = "normal"] =
          typeof reading === "string" ? ([reading, 0] as const) : reading;
        return { kind, name, value, count, tone, info: detail + " " + caption };
      });
    },
    links(state) {
      const [, route] = observe(state);
      const links: number[][] = [];
      route.slice(1).forEach((b, i) => {
        const a = route[i];
        if (a !== b && !links.some((pair) => pair.includes(a) && pair.includes(b))) links.push([a, b]);
      });
      return links;
    },
  };
}
