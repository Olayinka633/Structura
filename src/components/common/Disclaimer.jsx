import React from 'react';
import { AlertTriangle } from 'lucide-react';

export function Disclaimer({ text }) {
  return (
    <div className="disclaimer-box" role="note">
      <AlertTriangle size={17} />
      <div>
        <strong>Preliminary Estimate Disclaimer: </strong>
        {text ||
          'Calculations and cost estimates on Structura are for preliminary planning only and may vary depending on site conditions, local material prices, specifications, workmanship, and professional assessment. Always consult a qualified civil/structural engineer or quantity surveyor before construction.'}
      </div>
    </div>
  );
}
