import React, { useState } from 'react';
import { Button, Form, Input, Card, Typography, notification } from 'antd';

import { login } from '../api/authApi';
import { useUIStore } from '../store/useUIStore';
import logger from '../utils/logger';

const { Title } = Typography;
const KEY_PASS = '07ba959153fe7eec778361bf42079439';

export default function LoginPage() {
  const [form] = Form.useForm();
  const [localLoading, setLocalLoading] = useState(false);
  const setGlobalLoading = useUIStore((s) => s.setGlobalLoading);

  const onFinish = async (values) => {
    const { email, password } = values;
    setLocalLoading(true);
    setGlobalLoading(true);
    try {
      await login({ email, password, key_pass: KEY_PASS });
      window.dispatchEvent(new Event('spa-auth-success'));
    } catch (error) {
      logger.error('LOGIN_FAILED', error);
      notification.error({
        message: 'Login failed',
        description:
          error?.response?.data?.message ||
          error?.response?.data?.error ||
          error?.message ||
          'Please check your credentials.',
      });
    } finally {
      setLocalLoading(false);
      setGlobalLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 520, margin: '48px auto', padding: 16 }}>
      <Card>
        <Title level={3} style={{ marginBottom: 8 }}>
          Spa & Wellness Login
        </Title>
        <Form
          form={form}
          name="login"
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ email: 'react@hipster-inc.com', password: 'React@123' }}
        >
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Please enter your email.' },
              { type: 'email', message: 'Please enter a valid email.' },
            ]}
          >
            <Input autoComplete="email" />
          </Form.Item>

          <Form.Item
            name="password"
            label="Password"
            rules={[{ required: true, message: 'Please enter your password.' }]}
          >
            <Input.Password autoComplete="current-password" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block loading={localLoading}>
              Login
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

