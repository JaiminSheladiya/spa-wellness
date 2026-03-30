import React from 'react';
import { Select } from 'antd';

export default function TherapistSelect({ value, options = [], loading = false, onChange, ...rest }) {
  return (
    <Select
      showSearch
      allowClear
      placeholder="Select therapist"
      optionFilterProp="label"
      filterOption={(input, option) =>
        String(option?.label ?? '')
          .toLowerCase()
          .includes(String(input).toLowerCase())
      }
      getPopupContainer={() => document.body}
      listHeight={400}
      value={value}
      onChange={onChange}
      options={options}
      loading={loading}
      {...rest}
    />
  );
}

