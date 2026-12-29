# ConceptVerse Introduction

Help first-time visitors understand what ConceptVerse teaches, see how an application works, and choose where to learn more.

## In scope

**Home page.** Show the Introduction at `/` on every visit. Include a visible **Skip to chapters** shortcut. Present three parts in sequence.

1. Welcome visitors and explain why ConceptVerse uses interactive 3D lessons.
2. Walk through one application action from the browser to storage and back. Show how a larger system handles that action.
3. Guide visitors to the chapters and help them pick their next lesson.

## Navigation

**Approved routing.** Give HTTP its own `/http` page and redirect `/learn/intro` to `/`. Update the [chapter routes](src/data/chapters.ts), sidebar selection, HTTPS previous button, and [navigation checks](scripts/check-lessons.mjs). Verify the path from Introduction to HTTP to HTTPS in both directions.

## Walkthrough

Follow a signed-in visitor through the [18-step application walkthrough](APPLICATION-FLOW-PLAN.md). Show how the browser opens the app, saves an edit through the API and receives confirmation. Then follow the event that updates search. Place the clickable guide above Explore the chapters.

## Chapter guide

**Continue to HTTP** is the primary action after the walkthrough. Link to [Authorization](src/data/learning-lessons.ts#L260) for the permission check, [Transactions & Rollback](src/data/additional-lessons.ts#L214) for the database commit, and the full chapter library. The welcome shortcut leads to this guide.

## Implementation and checks

1. Move HTTP to its own route and connect the home page, sidebar, search and previous/next links. Check direct visits and the existing Introduction URL.
2. Reuse the HTTPS computer, server racks, labels and controls. Check the permission decision before the write, confirmation after commit, background indexing, pause and replay from URL entry.
3. Add the guide and verify each destination from both the shortcut and the end of playback. Check both themes, desktop and phone layouts, readable labels, inspection, camera reset, lint, production build and lesson navigation.
