"""Core Linear Algebra and Battery Simulation engine for SmartSolar (LG-15)."""

from __future__ import annotations

from typing import Any, Sequence
import numpy as np

PERIOD_LABELS: tuple[str, ...] = ("Morning", "Afternoon", "Evening")

DEFAULT_SOLAR_MATRIX: list[list[float]] = [
    [1.0, 3.0, 0.0],
    [1.0, 3.0, 0.0],
    [0.0, 2.0, 0.0],
]

DEFAULT_DEMAND_VECTOR: list[float] = [1.0, 3.0, 4.0]


def simulate_energy_system(
    solar_matrix: Sequence[Sequence[float]] = DEFAULT_SOLAR_MATRIX,
    demand_vector: Sequence[float] = DEFAULT_DEMAND_VECTOR,
    *,
    battery_capacity: float = 5.0,
    initial_charge: float = 2.0,
    charge_efficiency: float = 0.90,
    discharge_efficiency: float = 0.90,
    period_labels: Sequence[str] = PERIOD_LABELS,
) -> dict[str, Any]:
    """Compute matrix/vector energy balance and simulate battery charging & discharging."""
    S = np.asarray(solar_matrix, dtype=float)
    D = np.asarray(demand_vector, dtype=float)

    if S.ndim != 2 or S.shape[0] < 1 or S.shape[1] < 1:
        raise ValueError("solar_matrix must be a non-empty 2D matrix (panels x periods).")
    if D.ndim != 1 or D.shape[0] != S.shape[1]:
        raise ValueError(f"demand_vector length ({D.size}) must match number of periods ({S.shape[1]}).")
    if np.any(S < 0) or np.any(D < 0):
        raise ValueError("Solar generation and electricity demand values must be non-negative.")
    if battery_capacity < 0:
        raise ValueError("battery_capacity must be non-negative.")
    if not (0 <= initial_charge <= battery_capacity):
        raise ValueError("initial_charge must be between 0 and battery_capacity.")
    if not (0 < charge_efficiency <= 1.0) or not (0 < discharge_efficiency <= 1.0):
        raise ValueError("Charging and discharging efficiencies must be in (0, 1.0].")

    # Matrix column-wise summation -> total solar generation vector G
    G = np.sum(S, axis=0)
    # Vector subtraction -> net energy N = G - D
    N = G - D
    surplus = np.maximum(G - D, 0.0)
    deficit = np.maximum(D - G, 0.0)

    labels = list(period_labels) if len(period_labels) == S.shape[1] else [f"Period {i + 1}" for i in range(S.shape[1])]

    charge = float(initial_charge)
    periods: list[dict[str, Any]] = []
    total_stored = 0.0
    total_curtailed = 0.0
    total_shortage = 0.0

    for j, label in enumerate(labels):
        gen_j = float(G[j])
        dem_j = float(D[j])
        net_j = float(N[j])
        surp_j = float(surplus[j])
        def_j = float(deficit[j])

        stored = 0.0
        withdrawn = 0.0
        delivered_by_battery = 0.0
        curtailed = 0.0
        shortage = 0.0

        if net_j > 0:
            available_space = battery_capacity - charge
            stored = min(available_space, surp_j * charge_efficiency)
            input_consumed = stored / charge_efficiency if stored > 0 else 0.0
            curtailed = max(0.0, surp_j - input_consumed)
            charge += stored
            total_stored += stored
            total_curtailed += curtailed
            status = "Charging (Full)" if np.isclose(charge, battery_capacity) else "Charging"
        elif net_j < 0:
            max_deliverable = charge * discharge_efficiency
            delivered_by_battery = min(def_j, max_deliverable)
            withdrawn = delivered_by_battery / discharge_efficiency if delivered_by_battery > 0 else 0.0
            shortage = max(0.0, def_j - delivered_by_battery)
            charge = max(0.0, charge - withdrawn)
            total_shortage += shortage
            status = "Shortage (Battery Empty)" if shortage > 1e-9 else "Discharging"
        else:
            status = "Balanced"

        periods.append(
            {
                "period": label,
                "generation_kwh": round(gen_j, 4),
                "demand_kwh": round(dem_j, 4),
                "net_kwh": round(net_j, 4),
                "surplus_kwh": round(surp_j, 4),
                "deficit_kwh": round(def_j, 4),
                "status": status,
                "energy_stored_kwh": round(stored, 4),
                "energy_withdrawn_kwh": round(withdrawn, 4),
                "demand_supplied_by_battery_kwh": round(delivered_by_battery, 4),
                "curtailed_kwh": round(curtailed, 4),
                "shortage_kwh": round(shortage, 4),
                "battery_charge_after_kwh": round(charge, 4),
            }
        )

    return {
        "solar_matrix": S,
        "generation_vector": G,
        "demand_vector": D,
        "net_energy_vector": N,
        "surplus_vector": surplus,
        "deficit_vector": deficit,
        "total_generation_kwh": round(float(np.sum(G)), 4),
        "total_demand_kwh": round(float(np.sum(D)), 4),
        "initial_charge_kwh": round(float(initial_charge), 4),
        "final_charge_kwh": round(charge, 4),
        "total_stored_kwh": round(total_stored, 4),
        "total_curtailed_kwh": round(total_curtailed, 4),
        "total_shortage_kwh": round(total_shortage, 4),
        "battery_capacity_kwh": round(float(battery_capacity), 4),
        "periods": periods,
    }


if __name__ == "__main__":
    res = simulate_energy_system()
    print("Solar Generation Vector G:", res["generation_vector"])
    print("Electricity Demand Vector D:", res["demand_vector"])
    print("Net Energy Vector N = G - D:", res["net_energy_vector"])
    print(f"Total Generation: {res['total_generation_kwh']} kWh | Total Demand: {res['total_demand_kwh']} kWh")
    print(f"Final Battery Charge: {res['final_charge_kwh']} kWh | Total Shortage: {res['total_shortage_kwh']} kWh")
    for p in res["periods"]:
        print(" ", p)
