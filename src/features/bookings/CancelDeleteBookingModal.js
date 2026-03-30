import React, { useEffect, useState } from 'react';
import { Button, Divider, Modal, Radio, Space } from 'antd';

const BRAND = '#2C1308';
const ORANGE = '#EA580C';

export default function CancelDeleteBookingModal({ open, onClose, onConfirm, submitting }) {
  const [choice, setChoice] = useState('normal');

  useEffect(() => {
    if (open) setChoice('normal');
  }, [open]);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={400}
      closable
      destroyOnClose
      title={<span style={{ fontWeight: 700, fontSize: 17, color: '#111827' }}>Cancel / Delete Booking</span>}
      styles={{ body: { paddingTop: 8 } }}
      rootClassName="cancel-delete-booking-modal"
    >
      <style>{`
        .cancel-delete-booking-modal .ant-radio-checked .ant-radio-inner {
          border-color: ${ORANGE} !important;
          background-color: ${ORANGE} !important;
        }
        .cancel-delete-booking-modal .ant-radio:hover .ant-radio-inner {
          border-color: ${ORANGE};
        }
      `}</style>

      <p style={{ margin: '0 0 16px', color: '#4B5563', fontSize: 14 }}>Please select the cancellation type.</p>

      <Radio.Group value={choice} onChange={(e) => setChoice(e.target.value)} style={{ width: '100%' }}>
        <Space direction="vertical" size={14} style={{ width: '100%' }}>
          <Radio value="normal" style={{ fontSize: 15, color: '#111827' }}>
            Normal Cancellation
          </Radio>
          <Radio value="noshow" disabled style={{ fontSize: 15, color: '#9CA3AF' }}>
            No Show
          </Radio>
          <Divider style={{ margin: '4px 0' }} />
          <div>
            <Radio value="delete" style={{ fontSize: 15, color: '#111827' }}>
              Just Delete It
            </Radio>
            <div
              style={{
                marginLeft: 24,
                marginTop: 6,
                fontSize: 12,
                color: '#9CA3AF',
                lineHeight: 1.45,
                maxWidth: 320,
              }}
            >
              Bookings with a deposit cannot be deleted. Please cancel instead to retain a proper record.
            </div>
          </div>
        </Space>
      </Radio.Group>

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 12,
          marginTop: 24,
          paddingTop: 8,
        }}
      >
        <Button
          onClick={onClose}
          disabled={submitting}
          style={{
            borderColor: ORANGE,
            color: ORANGE,
            fontWeight: 600,
            minWidth: 100,
          }}
        >
          Cancel
        </Button>
        <Button
          type="primary"
          loading={submitting}
          onClick={() => onConfirm?.(choice)}
          style={{
            background: BRAND,
            borderColor: BRAND,
            fontWeight: 600,
            minWidth: 100,
          }}
        >
          Next
        </Button>
      </div>
    </Modal>
  );
}
