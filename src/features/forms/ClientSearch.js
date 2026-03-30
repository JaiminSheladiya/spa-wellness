import React from 'react';
import { Button, Select } from 'antd';
import { PlusCircleOutlined } from '@ant-design/icons';

export default function ClientSearch({
  value,
  options = [],
  loading = false,
  onChange,
  onCreateClick,
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        width: '100%',
        gap: 4,
        borderBottom: '1px solid #E5E7EB',
        paddingBottom: 6,
      }}
    >
      <Select
        showSearch
        allowClear
        placeholder="Search or create client"
        optionFilterProp="label"
        value={value}
        onChange={onChange}
        options={options}
        loading={loading}
        variant="borderless"
        style={{ flex: 1, minWidth: 0 }}
      />
      <Button
        type="text"
        icon={<PlusCircleOutlined style={{ fontSize: 20, color: '#9CA3AF' }} />}
        onClick={onCreateClick}
        aria-label="Create new client"
        style={{ flexShrink: 0 }}
      />
    </div>
  );
}

