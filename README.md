# SmartSolar (LG-15)

Smart Solar Energy Optimization and Power Management System using Linear Algebra and Python.

## Project Structure

- `solar.py` — Matrix/vector calculations (`S`, `G = sum(S, axis=0)`, `N = G - D`) and battery charging/discharging simulation.
- `app.py` — Interactive Streamlit dashboard displaying KPIs, matrices/vectors, Matplotlib charts, and battery alerts.
- `test_solar.py` — Automated verification tests matching the mathematical example.
- `requirements.txt` — Python dependencies (`numpy`, `streamlit`, `matplotlib`, `pandas`).

## Setup & Run (Windows PowerShell)

```powershell
cd SmartSolar
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m streamlit run app.py
```
