## Problem

Ready-mix concrete starts setting the moment it is mixed. An order becomes several pours, each pour needs a pump, a crew and a steady stream of mixer trucks, and every minute a truck waits on site costs money. Prices have to stay above a cost that moves with materials, distance and overheads, and the customer pays for what was actually poured, not what was ordered.

PlantFlow runs that whole flow for companies with several plants, from the first quote to the invoice. One hosted system serves many companies, each with its own plants, people and data.

## Role

I built PlantFlow alone: product scope, domain rules, data model, API, web app, tests and deployment. PlantFlow is my own product, built independently of my employer's systems and code. I worked with Claude Code as an AI pair programmer, under my direction. The domain model comes from public knowledge of how ready-mix plants work, and the demo data in the clips below is made up.

## A day in PlantFlow

The four clips follow one order through a working day: it is created and approved, planned into the evening shift, batched and delivered, and then shows up on the live board.

### From draft to confirmed order

A sales rep builds the order. Every line is priced against a floor worked out from the approved recipe, material costs, overheads, distance and margin, and selling below that floor needs approval. The order then moves through its approval stages until the customer confirms.

![Creating an order and taking it through approval and confirmation](/projects/plantflow/order-flow.mp4)

### Planning the shift

Each plant plans its shift as a set of pours with pumps and crews. Clashes, pump rest and missing site surveys are caught before the plant manager approves the plan.

![The planning board with pours, pumps and crews](/projects/plantflow/planning.mp4)

### The batching console

Built for the plant operator on a tablet. Each pour is a card, late pours come first, and the next thing to do is always the one yellow button.

![The batching console taking a load from the plant to the pour and back](/projects/plantflow/batching.mp4)

### The live operations board

Planned against actual time for every step of every pour. A ring is the plan, a dot is what happened, and anything more than a set number of minutes behind turns red.

![The live operations board, from the morning to the evening shift](/projects/plantflow/live-board.mp4)

![One load's steps on the live board, with planned and actual times and one late arrival](/projects/plantflow/load-cycle.svg "One load from plant to pour and back. The arrival on site was 21 minutes late, so it shows in red.")

## Approach

### Company isolation in one place

Every company-owned table carries a company id, and a single EF Core global query filter applies it to every query. Controllers don't filter by company themselves, so there is no per-controller check to forget: another company's ids simply return 404. Sixteen integration tests cover isolation on its own.

The diagram follows three requests down the same path:

- A dispatcher at Company A opens one of their orders, and gets it.
- A sales rep without the billing permission tries to issue an invoice, and the permission check refuses with 403.
- Someone at Company B guesses the id of Company A's order. The company filter means it doesn't exist for them, so they get 404.

![Three requests: one served, one refused by permissions with 403, one refused by company isolation with 404](/projects/plantflow/guards.svg "Every request passes the same guards: permissions first, then the company filter.")

### The API decides access, not the screen

Each request loads the user's permissions, cached briefly and cleared on any change. There are 60 permissions across 11 default roles. An explicit deny beats a role's grant, a disabled user is out on the next request, and an admin can't lock themselves or the company out.

### Approved records never change

An approved price, cost or recipe is never edited. A change is a new row that goes through approval, so every past order can still be explained by the numbers it was priced with.

### One place for money rules

A single service turns loads and returns into the billed quantity, so no two screens can disagree about what a customer owes. Invoices come in two layouts: a standard commercial invoice, and Mushak 6.3, the VAT invoice Bangladesh requires.

### Ask PlantFlow, without sending company data

Managers can ask questions in plain language and get figures back. Before anything leaves the server, names, codes, numbers, phone numbers and emails are replaced with placeholders such as `[CUSTOMER_1]`, and a question containing a word the system can't classify is not sent at all. Claude returns one query in a fixed JSON schema and has no tools, so it can't read or change anything. The figures are then computed locally against the company's own data.

The feature is off by default and has daily and per-minute limits. A company can add its own Anthropic key, which is stored encrypted.

## Testing and delivery

The backend tests start a real SQL Server 2022 in Docker with Testcontainers, apply the real migrations and call the real API. They cover happy paths, refusal messages and permission gates. CI runs them on every pull request, along with lint and a production build of the web app.

Deploys are started by hand, because a release with a migration needs a database backup first. The workflow publishes the API with the web app inside it, so production is a single origin with no CORS. After deploying, it polls the health endpoint until the database reports healthy, then checks every live web file's size against the build.

## Outcome

PlantFlow is in early sales conversations with ready-mix companies, offered as one end-to-end system: quotes priced above cost, orders split into pours, shift planning, the batching console, the live operations board for trucks and pumps, approvals, and invoices for what was actually poured. The source code is private; access on request.
