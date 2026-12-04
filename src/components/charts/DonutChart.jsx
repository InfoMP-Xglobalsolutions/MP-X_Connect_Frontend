import React from 'react';
import PieChart from './PieChart';

export const DonutChart = (props) => {
  return <PieChart {...props} innerRadius={55} />;
};

export default DonutChart;
