# How a Web Application Works

Help beginners follow a user action from the browser to the database and understand how microservices work together in a medium-sized application.

## In scope

- Use a generic web application so the example applies across industries.
- Rename the Introduction topic to “How a Web Application Works”.
- Show an interactive 3D walkthrough with a load balancer, an API gateway, and services with distinct jobs.
- Place detailed numbered steps below the scene and above **Explore the chapters**. Highlight the current step during playback. Selecting a step jumps to that stage and highlights the relevant components.
- Keep the existing chapter guide.
- Replace the simple Save preview and expanded replay with one continuous 18-step walkthrough. Replay starts at the URL.

## Approved walkthrough

Show a few components at a time. The 18 steps illustrate one possible architecture for a signed-in visitor. The visitor saves an edit once.

| Stage | What the learner sees |
| --- | --- |
| 1–5 · Open the app | The user enters a URL. DNS resolves the host. The browser establishes HTTPS over TCP and TLS. An edge firewall checks the request, the CDN delivers static files, and the browser renders the React interface. |
| 6–14 · Save a change | The browser sends an edit over HTTPS. A load balancer picks a gateway instance. The gateway validates the sign-in token and routes the request. The application checks permissions with a separate service, which can reuse a valid cached policy. The app borrows a database connection, commits the edit and an event record, then returns success to the browser. |
| 15–18 · Process an event | A publisher sends the committed event to a queue. A worker reads it and updates a search index. This can run in parallel with the reply. The browser can show Saved as soon as it receives confirmation. |

## Interaction and verification

Use one ordered list to drive the [3D animation](src/components/scene/introduction-scene.tsx), active caption and detailed guide. Reuse the existing model inspection, playback and camera controls. Group the guide by phase so learners can revisit a step without watching the entire sequence.

Check all 18 steps in order and by direct selection. Verify that the browser shows Saved after the database commit and success reply, independently of indexing. Check readability on phones and desktops in both themes, navigation from the sidebar and search, and access to the chapter guide.
