// 概览看板（UIUX §6.2）：4 张统计卡（产品总数/未处理询盘/在招职位/简历投递）+ 快速入口。
import { useEffect, useState } from 'react'
import { Button, Card, Col, Row, Statistic, message } from 'antd'
import {
  AppstoreOutlined,
  ContainerOutlined,
  FileTextOutlined,
  MailOutlined,
  SolutionOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../auth/AppContext'
import * as api from '../api/admin'

interface Stats {
  products: number
  inquiriesPending: number
  jobsActive: number
  applications: number
}

export function Dashboard() {
  const { t } = useApp()
  const navigate = useNavigate()
  const [stats, setStats] = useState<Stats>({ products: 0, inquiriesPending: 0, jobsActive: 0, applications: 0 })

  useEffect(() => {
    void (async () => {
      try {
        const [prod, inq, jobs, apps] = await Promise.all([
          api.listProducts({ page: 1, page_size: 1 }),
          api.listInquiries({ status: 0 }),
          api.listJobs(),
          api.listApplications(),
        ])
        setStats({
          products: prod.total,
          inquiriesPending: inq.length,
          jobsActive: jobs.filter((j) => j.status === 1).length,
          applications: apps.length,
        })
      } catch {
        message.error('加载概览失败')
      }
    })()
  }, [])

  const cards = [
    { title: t('dashboard.productTotal'), value: stats.products, icon: <AppstoreOutlined />, to: '/products', color: '#2563eb' },
    { title: t('dashboard.inquiryPending'), value: stats.inquiriesPending, icon: <MailOutlined />, to: '/inquiries', color: '#d97706' },
    { title: t('dashboard.jobActive'), value: stats.jobsActive, icon: <SolutionOutlined />, to: '/jobs', color: '#16a34a' },
    { title: t('dashboard.applicationTotal'), value: stats.applications, icon: <ContainerOutlined />, to: '/applications', color: '#06b6d4' },
  ]

  const quick = [
    { label: t('action.createProduct'), to: '/products', icon: <AppstoreOutlined /> },
    { label: t('action.createNews'), to: '/news', icon: <FileTextOutlined /> },
    { label: t('action.createJob'), to: '/jobs', icon: <SolutionOutlined /> },
    { label: t('menu.inquiries'), to: '/inquiries', icon: <MailOutlined /> },
  ]

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>{t('dashboard.title')}</h2>
      <Row gutter={[16, 16]}>
        {cards.map((c) => (
          <Col key={c.title} xs={12} md={6}>
            <Card hoverable onClick={() => navigate(c.to)}>
              <Statistic
                title={c.title}
                value={c.value}
                prefix={<span style={{ color: c.color }}>{c.icon}</span>}
                valueStyle={{ color: c.color, fontWeight: 700 }}
              />
            </Card>
          </Col>
        ))}
      </Row>
      <Card title={t('dashboard.quick')} style={{ marginTop: 16 }}>
        <Row gutter={[12, 12]}>
          {quick.map((q) => (
            <Col key={q.label} xs={12} sm={6}>
              <Button block icon={q.icon} onClick={() => navigate(q.to)}>
                {q.label}
              </Button>
            </Col>
          ))}
        </Row>
      </Card>
    </div>
  )
}
