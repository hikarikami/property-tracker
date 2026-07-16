# Property search criteria

Copy this file to `CRITERIA.md`, then replace the examples with your own needs:

```bash
cp CRITERIA.example.md CRITERIA.md
```

`CRITERIA.md` is intentionally ignored by Git. It can contain personal details,
locations, and scoring preferences without becoming part of the shared repository.

## About the renter

Describe your household, typical week, transport needs, how much time you spend at
home, and anything else that affects whether a property will suit you.

## Must-haves

- Example: at least two bedrooms
- Example: air conditioning
- Example: within the weekly budget

## Strong preferences

- Example: hard flooring
- Example: private outdoor space
- Example: limited shared walls

## Deal-breakers

- Example: no usable home-office space
- Example: an impractical commute

## Suitability rating

Define criteria whose weights add to 100%. For each property, give every criterion
a fulfillment value from 0 to 1, then calculate:

```text
weighted_total     = sum(weight * fulfillment)
suitability_rating = round(weighted_total / 10)
```

| Criterion | Weight | Full marks (1.0) | Partial (0.5-0.85) | Low (0-0.3) |
|---|---:|---|---|---|
| Example: bedrooms | 25% | Ideal room count and layout | Usable but compromised | Does not meet the need |
| Example: comfort | 25% | All comfort needs met | Most needs met | Major comfort issues |
| Example: privacy | 20% | Very private and quiet | Some shared walls | Likely noisy or overlooked |
| Example: commute | 20% | Define a formula or time band | Define a middle band | Define an unacceptable band |
| Example: location | 10% | Preferred area | Acceptable area | Unsuitable area |

Document any fixed formulas here. If commute or other enriched values are inputs,
say whether scoring must wait until enrichment has completed.

## Do not include in the score

List logistical or universal details that should be recorded but should not change
the suitability rating, such as inspection timing or standard lease conditions.

## Writing rules

Describe each property on its own merits. Avoid comparisons such as "best of the
current group," because the list will change and make those remarks stale.
