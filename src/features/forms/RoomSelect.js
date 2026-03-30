import React from 'react';
import { Select } from 'antd';

export default function RoomSelect({ value, options = [], loading = false, onChange, ...rest }) {
  return (
    <Select
      showSearch
      allowClear
      placeholder="Select room"
      optionFilterProp="label"
      value={value}
      onChange={onChange}
      options={options}
      loading={loading}
      {...rest}
    />
  );
}

