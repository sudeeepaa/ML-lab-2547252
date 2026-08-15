import React from 'react';

export default function EthicsNotice({ disclaimer }) {
  return (
    <div className="disclaimer">
      <strong>Research &amp; Academic Use Notice —</strong>{' '}
      {disclaimer ||
        'This system is a university research prototype (MCA CIA 3, CHRIST Deemed to be University). ' +
        'Predictions are generated from a machine learning model trained on historical CPCB data and serve as decision-support only. ' +
        'They do not constitute official AQI measurements, regulatory compliance data, or medical advice. ' +
        'Always refer to official CPCB monitoring stations and healthcare professionals for authoritative assessments.'}
    </div>
  );
}
