# ConceptVerse lesson review

[x] Reviewed, implemented and checked against the scene sequence. [ ] Pending. [!] Blocked.
Browser verification and any remaining checks are recorded separately below.

## Introduction

- [x] How a Web Application Works (`intro`)

## Networking

- [x] HTTP (`http`)
- [x] HTTPS (`https`)
- [x] TCP (`tcp`)
- [x] UDP (`udp`)
- [x] DNS (`dns`)
- [x] WebSocket (`websocket`)
- [x] IP routing (`network-routing`)

## Browser

- [x] How Browser Loads a Web Page (`browser-page-load`)
- [x] DOM (`browser-dom`)
- [x] CSSOM (`browser-cssom`)
- [x] Render Tree (`browser-render-tree`)
- [x] Layout / Reflow (`browser-layout-reflow`)
- [x] Paint & Compositing (`browser-paint-compositing`)
- [x] JavaScript Engine / V8 (`browser-js-engine`)
- [x] Browser Event Loop (`browser-event-loop`)
- [x] Browser Storage (`browser-storage`)
- [x] Web Workers (`browser-web-workers`)
- [x] Browser Cache (`browser-cache`)
- [x] Event propagation (`browser-events`)

## React

- [x] Components (`react-components`)
- [x] Props & State (`react-props-state`)
- [x] Virtual DOM (`react-virtual-dom`)
- [x] Reconciliation (`react-reconciliation`)
- [x] Rendering & Re-rendering (`react-rendering`)
- [x] React Fiber (`react-fiber`)
- [x] Hooks (`react-hooks`)
- [x] Event Handling (`react-event-handling`)
- [x] Context API (`react-context`)
- [x] Redux / Global State (`react-redux`)
- [x] React Query / Server State (`react-query`)
- [x] Client-side Routing (`react-client-routing`)
- [x] Server rendering & hydration (`react-hydration`)

## Backend

- [x] Node.js Runtime (`backend-node-runtime`)
- [x] Node.js Event Loop (`backend-node-event-loop`)
- [x] API Request Flow (`backend-api-request`)
- [x] Authentication (`backend-authentication`)
- [x] Authorization (`backend-authorization`)
- [x] Database Query Flow (`backend-database-query`)
- [x] Connection Pool (`backend-connection-pool`)
- [x] Redis / Caching (`backend-redis-cache`)
- [x] File Upload (`backend-file-upload`)
- [x] Background Jobs (`backend-background-jobs`)
- [x] Message Queue (`backend-message-queue`)
- [x] Microservices (`backend-microservices`)
- [x] WebSocket Backend (`backend-websocket`)
- [x] Rate Limiting (`backend-rate-limiting`)
- [x] Streams & backpressure (`backend-streams`)

## Apache Kafka

- [x] What Kafka Does (`kafka-introduction`)
- [x] Anatomy of an Event (`kafka-event`)
- [x] Topics and Brokers (`kafka-topics`)
- [x] Producers and Consumers (`kafka-producers`)
- [x] Partitions (`kafka-partitions`)
- [x] Keys and Ordering (`kafka-keys`)
- [x] Offsets and Commits (`kafka-offsets`)
- [x] Replay and Reset (`kafka-replay`)
- [x] Independent Consumer Groups (`kafka-groups`)
- [x] Partition Assignment (`kafka-assignment`)
- [x] Rebalancing (`kafka-rebalancing`)
- [x] Consumer Lag (`kafka-lag`)
- [x] Leaders and Followers (`kafka-replication`)
- [x] In-Sync Replicas (`kafka-isr`)
- [x] Partition Leader Election (`kafka-election`)
- [x] KRaft Controller Quorum (`kafka-kraft`)
- [x] Producer Acknowledgements (`kafka-acks`)
- [x] Retries and Idempotence (`kafka-idempotence`)
- [x] Delivery Guarantees (`kafka-delivery`)
- [x] Transactions and Exactly-Once Processing (`kafka-transactions`)
- [x] Retention and Segments (`kafka-retention`)
- [x] Log Compaction (`kafka-compaction`)
- [x] Kafka Connect (`kafka-connect`)
- [x] Kafka Streams and Windows (`kafka-streams`)

## Databases

- [x] Tables & keys (`db-tables`)
- [x] Joining tables (`db-joins`)
- [x] B-tree indexes (`db-index`)
- [x] Transactions & rollback (`db-transactions`)
- [x] Replication & lag (`db-replication`)

## AWS

- [x] Regions & Availability Zones (`aws-regions`)
- [x] VPCs & subnets (`aws-vpc`)
- [x] EC2 instances (`aws-ec2`)
- [x] S3 objects (`aws-s3`)
- [x] IAM roles & policies (`aws-iam`)
- [x] Lambda triggers (`aws-lambda`)

## Docker

- [x] Image layers (`docker-images`)
- [x] Running containers (`docker-containers`)
- [x] Port publishing (`docker-ports`)
- [x] Persistent volumes (`docker-volumes`)
- [x] Compose networking (`docker-compose`)

## Kubernetes

- [x] Pods & nodes (`k8s-pods`)
- [x] Deployments & replicas (`k8s-deployments`)
- [x] Services & discovery (`k8s-services`)
- [x] Rolling updates (`k8s-rollouts`)

## System Design

- [x] Load balancing (`design-lb`)
- [x] Edge caching & CDNs (`design-cdn`)
- [x] Sharding (`design-sharding`)
- [x] Circuit breakers (`design-failure`)

## Verification notes

- Added plain-language introductions for all 96 topics and 11 sidebar categories. Checked every category toggle in Chrome at 320px and 1360px in both themes. Sampled lesson headers from 320px through 1360px and confirmed that Kafka Streams keeps a separate experiment prompt.

- 43 original lessons reviewed and 29 added. No pending or blocked implementations.
- Run `npm run lint`, then `npm run build`, then `node scripts/check-lessons.mjs`. All passed for 96 lesson pages. The last command compares each generated sidebar and its navigation labels and tabs with this list.
- Chrome smoke checks covered all lesson pages, the example tab and both themes across desktop and phone viewports. Reran flagged label checks after resizing. Verified WebGL stayed active for the six original Networking scenes at 390px after the loading fix.
- After the HTTP and HTTPS model update, Chrome checks covered all 15 steps at 320px, including label bounds, overlap, touch inspection, mouse hover, replay and camera reset. Checked both themes at desktop and phone sizes and rechecked DNS, TCP, DOM and React Components on a narrow screen.
- Verified Introduction playback through all 18 steps in Chrome, including Saved at step 14 and the chapter shortcut after indexing. Checked direct step selection and label bounds at 320, 390, 768, 1024 and 1400 pixels. Rechecked the updated browser actions and gateway labels at 320, 640 and 1400 pixels in light mode. Verified search and the HTTP and HTTPS navigation links.
- Run `node scripts/check-kafka.mjs` with Node 22.18+ to verify the 24 guides and alternate recovery paths. Chrome checks exercised each experiment at a phone width, with additional checks of mode switching, inspection, reset and navigation. Kafka is simulated locally. The examples were not run against a live cluster.
- Sampled hover, pinning, camera controls, replay, step progression and cross-page navigation on the introductory path. These were shared-control checks, not a manual walkthrough of every interaction and animation frame on every device. A development hydration warning during edits did not recur in the production retest.
- Examples are teaching snippets. They were not run against live AWS, Docker, Kubernetes or database resources.

## Technical references

- [TLS 1.3 handshake and traffic keys](https://www.rfc-editor.org/rfc/rfc8446)
- [AWS Regions and Zones](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-regions-availability-zones.html)
- [AWS subnet routing](https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Subnets.html)
- [IAM policy evaluation](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_evaluation-logic.html)
- [Docker image layers](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-an-image/)
- [Kubernetes Deployment rollout strategy](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)
