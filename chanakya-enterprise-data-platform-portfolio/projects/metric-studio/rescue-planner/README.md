# Food rescue planner

Decide how much stock each donor can send to each pantry on a single dispatch round. From the project root run:

```sh
node rescue-planner/allocate.mjs rescue-planner/example.json
```

Replace the fictional example with a locally prepared JSON file. Use one compatible food category and one time window per run. Donor supply, pantry capacity and route limit are whole kg. Route cost is a nonnegative integer per kg in one common unit such as cents. Omitted routes are unavailable. List only routes and recipients already cleared for that food, time and transport type. Confirm dispatches with the participants.

The solver first maximizes kg delivered, then minimizes linear cost through successive shortest augmenting paths. Reverse edges let it redirect stock when a greedy choice would strand supply. The output includes remaining stock and unused pantry capacity. It does not model truck tours, fixed costs, perishability, eligibility or food safety. This is a planning calculation, independent of the historical dashboard.
