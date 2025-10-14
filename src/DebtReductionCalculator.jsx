import React, { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "./components/ui/button";
import { Card, CardContent } from "./components/ui/card";

export default function DebtReductionCalculator() {
  const [debts, setDebts] = useState([
    { id: 1, name: "Credit Card", balance: 2500, rate: 18.9, minPayment: 75 },
    { id: 2, name: "Car Loan", balance: 8000, rate: 6.5, minPayment: 220 },
  ]);
  const [extraPayment, setExtraPayment] = useState(150);
  const [method, setMethod] = useState("avalanche");
  const [logs, setLogs] = useState([]);
  const [expandedMonths, setExpandedMonths] = useState([]);

  const COLORS = ["#6366F1", "#22C55E", "#F97316", "#06B6D4", "#E11D48", "#8B5CF6"];

  const updateDebt = (id, patch) => {
    setDebts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch } : d))
    );
  };

  const addDebt = () => {
    setDebts((prev) => [
      ...prev,
      { id: Date.now(), name: "New Debt", balance: 1000, rate: 10, minPayment: 50 },
    ]);
  };

  const removeDebt = (id) => {
    setDebts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleExpandToggle = (month) => {
    setExpandedMonths((prev) =>
      prev.includes(month)
        ? prev.filter((m) => m !== month)
        : [...prev, month]
    );
  };

  const reset = () => {
    setLogs([]);
  };

  const simulatePayments = () => {
    const newLogs = [];
    let debtsCopy = debts.map((d) => ({ ...d }));
    let month = 1;
    const startDate = new Date(); // ✅ Start from the current date
  
    while (debtsCopy.some((d) => d.balance > 0) && month < 360) {
      const totalMin = debtsCopy.reduce((acc, d) => acc + d.minPayment, 0);
      let remainingExtra = extraPayment;
      const payments = [];
  
      const sortedDebts = [...debtsCopy].sort((a, b) =>
        method === "avalanche" ? b.rate - a.rate : a.balance - b.balance
      );
  
      for (let d of sortedDebts) {
        if (d.balance <= 0) continue;
        const interest = (d.balance * d.rate) / 100 / 12;
        let paid = d.minPayment;
  
        if (remainingExtra > 0 && d === sortedDebts[0]) {
          paid += remainingExtra;
          remainingExtra = 0;
        }
  
        const principal = Math.min(paid - interest, d.balance);
        d.balance = +(d.balance - principal).toFixed(2);
  
        payments.push({
          id: d.id,
          name: d.name,
          paid,
          interest,
          remaining: d.balance,
        });
      }
  
      // ✅ Set date relative to current month
      newLogs.push({
        month,
        date: new Date(
          startDate.getFullYear(),
          startDate.getMonth() + (month - 1),
          1
        ),
        payments,
      });
  
      month++;
    }
  
    setLogs(newLogs);
  };
  
  const chartData = logs.map((l) => {
    const totalRemaining = l.payments.reduce((sum, p) => sum + p.remaining, 0);
    const totalInterest = l.payments.reduce((sum, p) => sum + p.interest, 0);
    const totalPaid = l.payments.reduce((sum, p) => sum + p.paid, 0);
    return {
      month: l.month,
      remaining: totalRemaining,
      interest: totalInterest,
      paid: totalPaid,
    };
  });

  const cumulativePayments = chartData.map((c, i) => ({
    month: c.month,
    cumulative: chartData
      .slice(0, i + 1)
      .reduce((sum, d) => sum + d.paid, 0),
  }));

  const debtComposition = debts.map((d, i) => ({
    name: d.name,
    value: d.balance,
    color: COLORS[i % COLORS.length],
  }));

  const toggleExpandAll = () => {
    if (expandedMonths.length === logs.length) setExpandedMonths([]);
    else setExpandedMonths(logs.map((l) => l.month));
  };

  return (
    <motion.div
      className="p-6 sm:p-8 max-w-6xl mx-auto space-y-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      {/* Header with Logo */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6"
      >
        <img
          src="/app.png"
          alt="App Logo"
          className="w-12 h-12 sm:w-14 sm:h-14 object-contain drop-shadow-md"
        />
        <h1 className="text-2xl sm:text-3xl font-bold text-indigo-700 text-center sm:text-left">
          💸 Debt Reduction Calculator
        </h1>
      </motion.div>

      {/* Debt Input Section */}
      <Card>
        <CardContent className="overflow-x-auto">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Your Debts</h2>
          <table className="w-full text-sm sm:text-base border-collapse">
            <thead className="bg-gray-50 text-gray-600 border-b">
              <tr>
                <th className="text-left py-2 px-3">Name</th>
                <th className="text-right py-2 px-3">Balance (£)</th>
                <th className="text-right py-2 px-3">APR (%)</th>
                <th className="text-right py-2 px-3">Min Payment (£)</th>
                <th className="text-center py-2 px-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {debts.map((d) => (
                <tr key={d.id} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-3">
                    <input
                      className="w-full border rounded-lg p-2"
                      value={d.name}
                      onChange={(e) => updateDebt(d.id, { name: e.target.value })}
                    />
                  </td>
                  <td className="py-2 px-3 text-right">
                    <input
                      type="number"
                      className="w-24 p-2 text-right border rounded-lg"
                      value={d.balance}
                      onChange={(e) =>
                        updateDebt(d.id, { balance: Number(e.target.value) })
                      }
                    />
                  </td>
                  <td className="py-2 px-3 text-right">
                    <input
                      type="number"
                      className="w-20 p-2 text-right border rounded-lg"
                      value={d.rate}
                      onChange={(e) =>
                        updateDebt(d.id, { rate: Number(e.target.value) })
                      }
                    />
                  </td>
                  <td className="py-2 px-3 text-right">
                    <input
                      type="number"
                      className="w-24 p-2 text-right border rounded-lg"
                      value={d.minPayment}
                      onChange={(e) =>
                        updateDebt(d.id, { minPayment: Number(e.target.value) })
                      }
                    />
                  </td>
                  <td className="py-2 px-3 text-center">
                    <Button
                      variant="destructive"
                      onClick={() => removeDebt(d.id)}
                    >
                      Remove
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Button className="mt-4" onClick={addDebt}>
            + Add Another Debt
          </Button>
        </CardContent>
      </Card>

      {/* Settings */}
      <Card>
        <CardContent>
          <h2 className="text-lg font-semibold text-gray-700 mb-3">Settings</h2>
          <label className="block font-medium text-gray-700 mb-1">
            Monthly Extra Payment (£)
          </label>
          <input
            type="number"
            className="w-full p-2 border rounded-lg mb-4"
            value={extraPayment}
            onChange={(e) => setExtraPayment(Number(e.target.value))}
          />

          <label className="block font-medium text-gray-700 mb-1">
            Repayment Method
          </label>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="w-full p-2 border rounded-lg mb-4"
          >
            <option value="avalanche">Avalanche (Highest APR first)</option>
            <option value="snowball">Snowball (Smallest balance first)</option>
          </select>

          <div className="flex flex-wrap gap-2">
            <Button onClick={simulatePayments}>Simulate Payments</Button>
            <Button variant="secondary" onClick={reset}>
              Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Charts Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardContent>
            <h3 className="font-semibold text-gray-700 mb-3">
              Total Remaining Balance
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="remaining" stroke="#6366F1" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h3 className="font-semibold text-gray-700 mb-3">
              Cumulative Payments
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={cumulativePayments}>
                <defs>
                  <linearGradient id="colorCum" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22C55E" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#22C55E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="cumulative"
                  stroke="#22C55E"
                  fillOpacity={1}
                  fill="url(#colorCum)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h3 className="font-semibold text-gray-700 mb-3">Debt Composition</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={debtComposition}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label
                >
                  {debtComposition.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Collapsible Payment History */}
      <motion.div className="p-4 sm:p-6 bg-white rounded-2xl shadow overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-800">
            Payment History
          </h2>
          <Button variant="secondary" onClick={toggleExpandAll}>
            {expandedMonths.length === logs.length ? "Collapse All" : "Expand All"}
          </Button>
        </div>

        <table className="w-full min-w-[900px] border-collapse text-sm sm:text-base">
          <thead className="bg-gray-50 sticky top-0 z-10 border-b">
            <tr className="text-gray-700">
              <th className="py-3 px-5 text-left w-[10%]">Month</th>
              <th className="py-3 px-5 text-left w-[30%]">Debt Name</th>
              <th className="py-3 px-5 text-right w-[20%]">Paid (£)</th>
              <th className="py-3 px-5 text-right w-[20%]">Interest (£)</th>
              <th className="py-3 px-5 text-right w-[20%]">Remaining (£)</th>
            </tr>
          </thead>

          <tbody>
            {logs.map((l) => (
              <React.Fragment key={l.month}>
                <tr
                  className="bg-gray-100 font-medium text-gray-700 cursor-pointer hover:bg-gray-200 transition-colors"
                  onClick={() => handleExpandToggle(l.month)}
                >
                  <td className="py-3 px-5" colSpan={5}>
                    <span className="mr-2">
                      {expandedMonths.includes(l.month) ? "▼" : "▶"}
                    </span>
                    Month #{l.month} —{" "}
                    <span className="text-gray-500 text-sm">
                    {new Date(l.date).toLocaleString("default", { month: "long", year: "numeric" })}
                    </span>
                  </td>
                </tr>

                <AnimatePresence>
                  {expandedMonths.includes(l.month) && (
                    <motion.tr
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <td colSpan={5} className="p-0">
                        <table className="w-full border-t">
                          <tbody>
                            {l.payments.map((p) => (
                              <tr
                                key={`${l.month}-${p.id}`}
                                className="border-b last:border-0 hover:bg-gray-50 transition-colors"
                              >
                                <td className="py-2 px-5 text-gray-500"></td>
                                <td className="py-2 px-5">{p.name}</td>
                                <td className="py-2 px-5 text-right">
                                  <span className="inline-block min-w-[80px] text-right px-2 py-1 bg-green-100 text-green-800 rounded-full">
                                    £{p.paid.toFixed(2)}
                                  </span>
                                </td>
                                <td className="py-2 px-5 text-right">
                                  <span className="inline-block min-w-[80px] text-right px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full">
                                    £{p.interest.toFixed(2)}
                                  </span>
                                </td>
                                <td className="py-2 px-5 text-right">
                                  <span className="inline-block min-w-[80px] text-right px-2 py-1 bg-blue-100 text-blue-800 rounded-full">
                                    £{p.remaining.toFixed(2)}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </td>
                    </motion.tr>
                  )}
                </AnimatePresence>
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </motion.div>
    </motion.div>
  );
}
