"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function AnalyticsChart({ data }: { data: any[] }) {
  // Sort data ascending by date for chronological display
  const chartData = [...data].reverse().map(s => ({
    name: `${s.testRun.agentVersion.agent.name} ${s.testRun.agentVersion.versionName}`,
    reliability: s.overallScore,
    safety: s.safetyScore,
    date: new Date(s.createdAt).toLocaleDateString()
  }));

  return (
    <div style={{ width: '100%', height: 300 }}>
      <ResponsiveContainer>
        <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#333" />
          <XAxis dataKey="name" stroke="#888" tick={{fontSize: 12}} />
          <YAxis stroke="#888" domain={[0, 100]} tick={{fontSize: 12}} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#111', borderColor: '#333', color: '#fff' }}
            itemStyle={{ color: '#fff' }}
          />
          <Legend />
          <Line type="monotone" dataKey="reliability" stroke="#3b82f6" activeDot={{ r: 8 }} strokeWidth={2} name="Overall Reliability" />
          <Line type="monotone" dataKey="safety" stroke="#10b981" strokeWidth={2} name="Safety Score" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
