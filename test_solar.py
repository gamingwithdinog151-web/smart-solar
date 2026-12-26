"""Verification tests for SmartSolar (LG-15 Linear Algebra simulation)."""

from __future__ import annotations

import numpy as np
import pytest

from solar import simulate_energy_system


def test_default_project_math_and_battery():
    res = simulate_energy_system()

    assert np.allclose(res["generation_vector"], [2.0, 8.0, 0.0])
    assert np.allclose(res["demand_vector"], [1.0, 3.0, 4.0])
    assert np.allclose(res["net_energy_vector"], [1.0, 5.0, -4.0])
    assert res["total_generation_kwh"] == 10.0
    assert res["total_demand_kwh"] == 8.0

    morning, afternoon, evening = res["periods"]
    # Step 1: 2.0 + 1.0 * 0.90 = 2.9 kWh
    assert morning["energy_stored_kwh"] == pytest.approx(0.9, abs=1e-4)
    assert morning["battery_charge_after_kwh"] == pytest.approx(2.9, abs=1e-4)
    # Step 2: capped at 5.0 kWh capacity
    assert afternoon["energy_stored_kwh"] == pytest.approx(2.1, abs=1e-4)
    assert afternoon["battery_charge_after_kwh"] == pytest.approx(5.0, abs=1e-4)
    # Step 3: 4.0 / 0.90 = 4.4444 withdrawn -> 0.5556 kWh remaining, 0 shortage
    assert evening["energy_withdrawn_kwh"] == pytest.approx(4.4444, abs=1e-3)
    assert evening["shortage_kwh"] == 0.0
    assert res["final_charge_kwh"] == pytest.approx(0.5556, abs=1e-3)


def test_battery_shortage_when_evening_demand_exceeds_storage():
    res = simulate_energy_system(
        solar_matrix=[[0.0, 0.0, 0.0]],
        demand_vector=[0.0, 0.0, 10.0],
        battery_capacity=5.0,
        initial_charge=2.0,
    )
    # Max deliverable from 2.0 kWh at 90% efficiency = 1.8 kWh -> shortage = 8.2 kWh
    evening = res["periods"][2]
    assert evening["demand_supplied_by_battery_kwh"] == pytest.approx(1.8, abs=1e-4)
    assert evening["shortage_kwh"] == pytest.approx(8.2, abs=1e-4)
    assert res["final_charge_kwh"] == 0.0
