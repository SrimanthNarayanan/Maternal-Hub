import { useMemo } from 'react';

export const usePatientMetrics = (details) => {
  return useMemo(() => {
    if (!details) return {};
    
    const visits = details.visits || [];
    const latestVisit = visits[visits.length - 1] || {};
    
    // Parse blood pressure
    const parseBloodPressure = (bpString) => {
      if (!bpString) return { systolic: 0, diastolic: 0 };
      const parts = bpString.split('/');
      return {
        systolic: parseInt(parts[0]) || 0,
        diastolic: parseInt(parts[1]) || 0
      };
    };

    // Calculate BMI
    const calculateBMI = () => {
      return details.patient?.BMI_VALUE || 0;
    };

    // Calculate average hemoglobin
    const calculateAverageHb = () => {
      const hbValues = visits.map(v => parseFloat(v.HEMOGLOBIN_LEVEL)).filter(v => !isNaN(v));
      return hbValues.length ? hbValues.reduce((a, b) => a + b, 0) / hbValues.length : 0;
    };

    // Calculate weight gain
    const calculateWeightGain = () => {
      if (visits.length < 2) return 0;
      const weights = visits.map(v => parseFloat(v.MATERNAL_WEIGHT)).filter(v => !isNaN(v));
      return weights.length ? weights[weights.length - 1] - weights[0] : 0;
    };

    // Calculate statuses
    const calculateStatuses = () => {
      return {
        bmiStatus: 'normal',
        bpStatus: 'normal', 
        hbStatus: 'normal',
        wgStatus: 'normal'
      };
    };

    // Predict delivery type
    const predictDeliveryType = () => {
      return "Normal Delivery";
    };

    const bp = parseBloodPressure(latestVisit.BLOOD_PRESSURE);
    
    return {
      bmi: calculateBMI(),
      systolic: bp.systolic,
      diastolic: bp.diastolic,
      avgHb: calculateAverageHb(),
      weightGain: calculateWeightGain(),
      gestAge: latestVisit.GESTATIONAL_AGE_WEEKS || 0,
      statuses: calculateStatuses(),
      predictedDelivery: predictDeliveryType()
    };
  }, [details]);
};