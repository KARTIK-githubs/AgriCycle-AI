
# AgriCycle AI

A crop residue management assistant that helps farmers compare alternatives to stubble burning based on their farming conditions, available machinery, budget and sowing deadlines.

Developed as part of the 1M1B AI for Sustainability Virtual Internship.

**Live Demo:** [agri-cycle-ai-ten.vercel.app](https://agri-cycle-ai-ten.vercel.app/)

## About the Project

Farmers in northern India often have a limited window between harvesting paddy and sowing their next crop. Managing leftover crop residue during this period can be difficult, especially when suitable machinery is unavailable or expensive.

AgriCycle was built to address this problem through a structured assessment. It compares different residue management methods, estimates operational costs and recommends options that fit the farmer's requirements.

The project uses a rule-based decision engine rather than an external AI service, keeping recommendations transparent and consistent.

## Features

- Farm assessment based on crop type, acreage, location and sowing dates.
- Residue management recommendations based on operational feasibility.
- Estimated management costs and turnaround time.
- Comparison of alternative management pathways.
- Interactive map for exploring machinery providers and agricultural resources.
- Explanations for recommended and excluded options.
- Step-by-step action plans.
- English and Hindi language support.
- Responsive interface for desktop and mobile devices.

## How It Works

The user enters their farm details, available machinery, harvest and sowing dates, and preferred management objective.

The decision engine first checks whether each management pathway is feasible based on:

- Crop compatibility
- Available time before sowing
- Machinery requirements
- Distance from listed equipment providers

Feasible options are then ranked using a weighted scoring algorithm that considers time, machinery, distance, cost, crop suitability and farmer priorities.

The scoring weights change depending on whether the farmer prioritizes lower costs, faster execution, economic value or soil health.

If none of the available pathways meet the requirements, the application returns **No feasible option** and explains the reasons instead of forcing a recommendation.

```mermaid
flowchart TD
    A["Farm Assessment"] --> B["Feasibility Check"]
    B --> C{"Feasible pathways?"}
    C -->|Yes| D["Weighted Scoring"]
    C -->|No| E["No Feasible Option"]
    D --> F["Ranked Recommendations"]
    F --> G["Cost and Resource Comparison"]
    G --> H["Action Plan"]
```

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| Build Tool | Vite |
| Mapping | Leaflet |
| Routing | React Router |
| Testing | Vitest |
| Deployment | Vercel |

The decision engine runs entirely in the browser. No backend server, database or external AI API is required.

## Running Locally

Make sure Node.js, npm and Git are installed.

Clone the repository:

```bash
git clone https://github.com/KARTIK-githubs/AgriCycle-AI.git
cd AgriCycle-AI
```

Install dependencies:

```bash
npm ci
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

Run the test suite:

```bash
npm test
```

Create a production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Project Structure

```text
AgriCycle-AI/
├── src/
│   ├── data/          # Pathway and resource data
│   ├── engine/        # Feasibility and scoring logic
│   ├── services/      # Recommendation explanations
│   └── ...
├── docs/             # Product specification and test plan
├── package.json
└── README.md
```

The main recommendation algorithm is implemented in [`src/engine/solver.ts`](src/engine/solver.ts).

Additional project documentation is available in the [`docs`](docs/) directory.

## Demo Scenarios

The application includes two editable sample assessments:

- **12-day sowing window:** Demonstrates how feasible management options are evaluated and ranked.
- **1-day sowing window:** Demonstrates how the engine handles situations where no available pathway is feasible.

Both scenarios use fictional farm details and can be modified to test different conditions.

## Testing

The project includes automated tests for the recommendation engine and its core functionality.

The tests cover important cases such as crop compatibility, sowing deadlines, machinery requirements, provider distance constraints and assessments with no feasible options.

## Limitations

AgriCycle is currently a decision-support prototype. Resource availability is based on predefined records, and operational costs are estimated using per-acre benchmarks.

Distances are calculated from district centres and represent straight-line distances rather than actual road distances.

Farmers should confirm local machinery availability, prices and agricultural suitability before acting on a recommendation.

## Future Improvements

- Integration with verified machinery and service provider directories.
- Real-time equipment availability.
- Road-based distance and transportation estimates.
- Support for additional crops and regions.
- Field testing with farmers and agricultural experts.

## Sustainability

The project aligns with the following United Nations Sustainable Development Goals:

- SDG 12 — Responsible Consumption and Production
- SDG 13 — Climate Action

## Acknowledgements

Developed during the 1M1B AI for Sustainability Virtual Internship, with a focus on practical technology solutions for agricultural residue management.
