// 后台登录页（对接 M2 POST /admin/login，JWT 存 localStorage，UIUX §6.1）。
import { Button, Card, Form, Input, Typography, message } from 'antd'
import { LockOutlined, UserOutlined } from '@ant-design/icons'
import { useState } from 'react'
import { useApp } from '../auth/AppContext'

const { Title, Paragraph } = Typography

export function Login() {
  const { login, t } = useApp()
  const [loading, setLoading] = useState(false)

  const onFinish = async (values: { username: string; password: string }) => {
    if (!values.username || !values.password) {
      message.warning(t('login.required'))
      return
    }
    setLoading(true)
    try {
      await login(values.username, values.password)
    } catch {
      message.error(t('login.fail'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg,#2563eb 0%,#06b6d4 100%)',
      }}
    >
      <Card style={{ width: 380 }} title={t('login.title')}>
        <Paragraph type="secondary">admin / admin</Paragraph>
        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item label={t('login.username')} name="username" rules={[{ required: true }]}>
            <Input prefix={<UserOutlined />} placeholder="admin" autoComplete="username" />
          </Form.Item>
          <Form.Item label={t('login.password')} name="password" rules={[{ required: true }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="••••••" autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading}>
            {t('login.submit')}
          </Button>
        </Form>
        <Title level={5} style={{ marginTop: 16, textAlign: 'center', background: 'linear-gradient(135deg,#2563eb,#06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          HUBLiT
        </Title>
      </Card>
    </div>
  )
}
