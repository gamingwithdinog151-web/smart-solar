"""Interactive Streamlit dashboard for SmartSolar (LG-15 Linear Algebra simulation)."""

from __future__ import annotations

import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import streamlit as st

from solar import DEFAULT_DEMAND_VECTOR, DEFAULT_SOLAR_MATRIX, PERIOD_LABELS, simulate_energy_system

st.set_page_config(
    page_title="SmartSolar — Linear Algebra Energy Management",
    page_icon="☀️",
    layout="wide",
)

st.title("☀️ Smart Solar Energy Optimization & Power Management System")
st.caption(
    "Software simulation using Linear Algebra (matrices, vectors, net energy balance G - D) "
    "and battery storage modeling."
)

with st.sidebar:
    st.header("Simulation Inputs")
    num_panels = st.number_input("Number of Solar Panels", min_value=1, max_value=10, value=3, step=1)

    st.subheader("Solar Panel Matrix S (kWh)")
    solar_rows: list[list[float]] = []
    for i in range(int(num_panels)):
        default_row = DEFAULT_SOLAR_MATRIX[i] if i < len(DEFAULT_SOLAR_MATRIX) else [1.0, 2.0, 0.0]
        cols = st.columns(3)
        m_val = cols[0].number_input(f"P{i + 1} Morn", min_value=0.0, value=float(default_row[0]), step=0.5, key=f"s_{i}_0")
        a_val = cols[1].number_input(f"P{i + 1} Aft", min_value=0.0, value=float(default_row[1]), step=0.5, key=f"s_{i}_1")
        e_val = cols[2].number_input(f"P{i + 1} Eve", min_value=0.0, value=float(default_row[2]), step=0.5, key=f"s_{i}_2")
        solar_rows.append([m_val, a_val, e_val])

    st.subheader("Electricity Demand Vector D (kWh)")
    d_cols = st.columns(3)
    demand_vec = [
        d_cols[0].number_input("Morning", min_value=0.0, value=float(DEFAULT_DEMAND_VECTOR[0]), step=0.5, key="d_0"),
        d_cols[1].number_input("Afternoon", min_value=0.0, value=float(DEFAULT_DEMAND_VECTOR[1]), step=0.5, key="d_1"),
        d_cols[2].number_input("Evening", min_value=0.0, value=float(DEFAULT_DEMAND_VECTOR[2]), step=0.5, key=f"d_2"),
    ]

    st.subheader("Battery Parameters")
    capacity = st.number_input("Battery Capacity (kWh)", min_value=0.5, max_value=100.0, value=5.0, step=0.5)
    initial_charge = st.slider("Initial Battery Charge (kWh)", min_value=0.0, max_value=float(capacity), value=min(2.0, float(capacity)), step=0.1)
    eta_charge = st.slider("Charging Efficiency", min_value=0.50, max_value=1.00, value=0.90, step=0.05)
    eta_discharge = st.slider("Discharging Efficiency", min_value=0.50, max_value=1.00, value=0.90, step=0.05)

res = simulate_energy_system(
    solar_rows,
    demand_vec,
    battery_capacity=float(capacity),
    initial_charge=float(initial_charge),
    charge_efficiency=float(eta_charge),
    discharge_efficiency=float(eta_discharge),
)

# Top KPI cards
k1, k2, k3, k4 = st.columns(4)
k1.metric("Total Solar Generation", f"{res['total_generation_kwh']:.2f} kWh")
k2.metric("Total Electricity Demand", f"{res['total_demand_kwh']:.2f} kWh")
k3.metric("Final Battery Charge", f"{res['final_charge_kwh']:.2f} kWh", delta=f"Cap {res['battery_capacity_kwh']:.1f} kWh")
k4.metric("Unmet Energy Shortage", f"{res['total_shortage_kwh']:.2f} kWh")

if res["total_shortage_kwh"] > 0:
    st.error(f"Deficit Alert: Battery reserves were insufficient by {res['total_shortage_kwh']:.2f} kWh.")
elif res["total_curtailed_kwh"] > 0:
    st.warning(
        f"Battery Reached Full Capacity ({res['battery_capacity_kwh']:.1f} kWh): "
        f"{res['total_curtailed_kwh']:.2f} kWh surplus could not be stored in this model."
    )
else:
    st.success("All period demands satisfied without shortage or battery overflow.")

# Linear Algebra Matrix & Vector Breakdown
st.subheader("1. Linear Algebra Matrix & Vector Representation")
c_left, c_right = st.columns(2)
with c_left:
    df_s = pd.DataFrame(
        res["solar_matrix"],
        index=[f"Panel {i + 1}" for i in range(res["solar_matrix"].shape[0])],
        columns=list(PERIOD_LABELS),
    )
    st.markdown("**Solar Generation Matrix $S$ (kWh)**")
    st.dataframe(df_s, use_container_width=True)

with c_right:
    df_vec = pd.DataFrame(
        {
            "Total Generation G": res["generation_vector"],
            "Electricity Demand D": res["demand_vector"],
            "Net Energy N = G - D": res["net_energy_vector"],
            "Surplus": res["surplus_vector"],
            "Deficit": res["deficit_vector"],
        },
        index=list(PERIOD_LABELS),
    )
    st.markdown("**Generation, Demand, and Net Balance Vectors (kWh)**")
    st.dataframe(df_vec, use_container_width=True)

# Visualizations
st.subheader("2. Generation vs. Demand & Battery Charge Trajectory")
g1, g2 = st.columns(2)

with g1:
    fig1, ax1 = plt.subplots(figsize=(6, 3.8))
    x = np.arange(len(PERIOD_LABELS))
    width = 0.35
    ax1.bar(x - width / 2, res["generation_vector"], width, label="Solar Generation G", color="#f59e0b")
    ax1.bar(x + width / 2, res["demand_vector"], width, label="Electricity Demand D", color="#2563eb")
    ax1.set_xticks(x)
    ax1.set_xticklabels(PERIOD_LABELS)
    ax1.set_ylabel("Energy (kWh)")
    ax1.set_title("Solar Generation vs. Electricity Demand")
    ax1.legend()
    ax1.grid(axis="y", linestyle="--", alpha=0.4)
    st.pyplot(fig1)

with g2:
    fig2, ax2 = plt.subplots(figsize=(6, 3.8))
    timeline_labels = ["Initial", *PERIOD_LABELS]
    charge_series = [res["initial_charge_kwh"]] + [p["battery_charge_after_kwh"] for p in res["periods"]]
    ax2.plot(timeline_labels, charge_series, marker="o", linewidth=2.5, color="#10b981", label="Battery Charge (kWh)")
    ax2.axhline(res["battery_capacity_kwh"], color="#ef4444", linestyle="--", alpha=0.7, label="Max Capacity")
    ax2.set_ylim(0, max(res["battery_capacity_kwh"] * 1.15, 1.0))
    ax2.set_ylabel("Battery Charge (kWh)")
    ax2.set_title("Battery Charge State Across Time Periods")
    ax2.legend()
    ax2.grid(True, linestyle="--", alpha=0.4)
    st.pyplot(fig2)

# Battery Simulation Table
st.subheader("3. Step-by-Step Battery Simulation")
st.dataframe(pd.DataFrame(res["periods"]), use_container_width=True)
st.info("Note: These values come from the illustrative linear-algebra simulation model, not physical hardware sensors.")
