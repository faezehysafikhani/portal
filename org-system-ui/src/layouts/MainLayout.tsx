import { useEffect, useState } from 'react'
import { Layout, Menu, Avatar, Dropdown, notification } from 'antd'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  DashboardOutlined, MailOutlined, CheckSquareOutlined,
  CustomerServiceOutlined, FormOutlined, BarChartOutlined, MessageOutlined,
  UserOutlined, LogoutOutlined, RobotOutlined, SettingOutlined,
  ContactsOutlined, UnorderedListOutlined,
  InboxOutlined, EditOutlined, BookOutlined,
  SwapOutlined,
  FileTextOutlined, SendOutlined, LeftOutlined, RightOutlined, WarningOutlined, TrophyOutlined, CalendarOutlined,
  AuditOutlined, ApartmentOutlined, TeamOutlined,
} from '@ant-design/icons'
import NotificationDropdown from '../components/NotificationDropdown'
import ReleaseNotesModal from '../components/ReleaseNotesModal'
import { apiFetch } from '../utils/api'
import './MainLayout.css'

const { Header, Sider, Content } = Layout
const performanceMenuKey = 'performance-group'

export default function MainLayout() {
  const [navCollapsed, setNavCollapsed] = useState(false)
  const [chartNavExpanded,setChartNavExpanded]=useState(false)
  const [narrow,setNarrow]=useState(()=>window.matchMedia('(max-width: 600px)').matches)
  const [canReviewPerformance, setCanReviewPerformance] = useState(false)
  const [canConfigurePerformance, setCanConfigurePerformance] = useState(false)
  const [canAssignPerformance, setCanAssignPerformance] = useState(false)
  const [canEvaluatePerformance, setCanEvaluatePerformance] = useState(false)
  const [canViewEvaluationReports, setCanViewEvaluationReports] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const narrowChart=narrow&&location.pathname==='/org-chart'
  const collapsed=narrowChart?!chartNavExpanded:navCollapsed
  useEffect(()=>{
    const query=window.matchMedia('(max-width: 600px)')
    const change=(e:MediaQueryListEvent)=>setNarrow(e.matches)
    query.addEventListener('change',change)
    return()=>query.removeEventListener('change',change)
  },[])
  const [user,setUser]=useState<{ id?: string; username?: string; roles?: string[]; avatarUrl?: string; fullName?: string }>(()=>JSON.parse(localStorage.getItem('user') || '{}'))
  useEffect(()=>{const sync=()=>setUser(JSON.parse(localStorage.getItem('user')||'{}'));window.addEventListener('profile-updated',sync);return()=>window.removeEventListener('profile-updated',sync)},[])
  useEffect(()=>{const name=sessionStorage.getItem('welcome-user');if(name){sessionStorage.removeItem('welcome-user');notification.success({message:`کاربر ${name}، خوش آمدید`,description:'ورود شما به سامانه با موفقیت انجام شد.',placement:'topLeft'})}},[])
  const serverPermissions: string[] = JSON.parse(localStorage.getItem('permissions') || '[]')
  const isAdmin = Array.isArray(user.roles) && user.roles.includes('Admin')
  useEffect(()=>{
    if (!user.id) return
    const controller = new AbortController()
    apiFetch('http://localhost:5043/api/v1/performance/config/access',{signal:controller.signal})
      .then(async response=>{
        if(response.ok&&!controller.signal.aborted){
          const access=await response.json()
          setCanReviewPerformance(Boolean(access.review));setCanConfigurePerformance(Boolean(access.settings))
          setCanEvaluatePerformance(Boolean(access.periodic));setCanViewEvaluationReports(Boolean(access.organization))
        }
      })
      .catch(()=>{})
    if(!isAdmin)apiFetch('http://localhost:5043/api/v1/performance/assignments/access',{signal:controller.signal})
      .then(async response=>{ if (response.ok && !controller.signal.aborted) setCanAssignPerformance(Boolean((await response.json()).canManage)) })
      .catch(()=>{})
    return ()=>controller.abort()
  },[user.id,isAdmin])
  const allowed = (code: string) => isAdmin || serverPermissions.includes(code)
  const pathname = location.pathname.replace(/\/+$/, '') || '/'
  const performanceSections = [
    { key: 'performance-personal', icon: <UserOutlined />, label: 'عملکرد شخصی', children: [
      { key: '/performance/me', icon: <DashboardOutlined />, label: 'عملکرد من' },
      { key: '/performance/tasks', icon: <UnorderedListOutlined />, label: 'وظایف من' },
      { key: '/performance/reports', icon: <CalendarOutlined />, label: 'گزارش‌های من' },
    ] },
    { key: 'performance-staff', icon: <TeamOutlined />, label: 'مدیریت کارکنان', children: [
      ...(isAdmin || canAssignPerformance ? [{ key: '/performance/assignments', icon: <CheckSquareOutlined />, label: 'واگذاری وظایف' }] : []),
      ...(canReviewPerformance ? [
        { key: '/performance/review', icon: <AuditOutlined />, label: 'تأیید گزارش‌ها' },
        { key: '/performance/team', icon: <BarChartOutlined />, label: 'عملکرد کارکنان' },
      ] : []),
      ...(canEvaluatePerformance ? [{ key: '/performance/evaluations', icon: <CalendarOutlined />, label: 'ارزیابی دوره‌ای' }] : []),
    ] },
    { key: 'performance-organization', icon: <ApartmentOutlined />, label: 'مدیریت سازمان', children: [
      ...(canViewEvaluationReports ? [{ key: '/performance/management-reports', icon: <FileTextOutlined />, label: 'گزارش‌های مدیریتی' }] : []),
      ...(canConfigurePerformance ? [{ key: '/performance/settings', icon: <SettingOutlined />, label: 'تنظیمات ارزیابی' }] : []),
    ] },
  ].filter(section => section.children.length > 0)
  const sectionKeys = new Set(performanceSections.map(section => section.key))
  const activePerformanceSection = performanceSections.find(section => section.children.some(item => item.key === pathname))
  const defaultPerformanceSection = activePerformanceSection?.key ?? 'performance-personal'
  const routeMenuGroup = pathname.startsWith('/ptms') ? 'tasks-group'
    : pathname.startsWith('/performance/') ? performanceMenuKey
    : pathname.startsWith('/letters') ? 'letters-group'
    : pathname.startsWith('/forms') ? 'forms-group' : null
  const menuContext = JSON.stringify([pathname, activePerformanceSection?.key, collapsed])
  const [menuOpenState, setMenuOpenState] = useState<{ context: string; keys: string[] }>()
  const defaultOpenKeys = collapsed || !routeMenuGroup ? []
    : routeMenuGroup === performanceMenuKey ? [performanceMenuKey, defaultPerformanceSection] : [routeMenuGroup]
  const openMenuKeys = menuOpenState?.context === menuContext ? menuOpenState.keys : defaultOpenKeys

  function changeOpenMenus(keys: string[]) {
    const root = keys.filter(key => !sectionKeys.has(key)).at(-1)
    const sections = keys.filter(key => sectionKeys.has(key))
    if (root === performanceMenuKey && !collapsed && !openMenuKeys.includes(root) && !sections.length) {
      sections.push(defaultPerformanceSection)
    }
    setMenuOpenState({ context: menuContext, keys: root ? [root, ...(root === performanceMenuKey ? sections : [])] : [] })
  }

  function toggleSidebar() {
    const nextCollapsed = !collapsed
    setMenuOpenState(undefined)
    if (narrowChart) setChartNavExpanded(!nextCollapsed)
    else setNavCollapsed(nextCollapsed)
  }
  const settingsLanding=allowed('company.view')?'/settings/company':allowed('users.view')?'/settings/users':'/settings'

  const menuItems = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: 'داشبورد' },
    ...((allowed('letters.inbox.view') || allowed('letters.registry.view') || allowed('letters.registry.internal.view') || allowed('letters.registry.incoming.view') || allowed('letters.registry.outgoing.view')) ? [{
      key: 'letters-group',
      icon: <MailOutlined />,
      label: 'نامه‌نگاری',
      children: [
        ...(allowed('letters.inbox.view') ? [{ key: '/letters', icon: <InboxOutlined />, label: 'کارتابل نامه' }] : []),
        ...(allowed('letters.inbox.view') ? [{ key: '/letters/sent', icon: <SendOutlined />, label: 'ارسالی‌ها' }] : []),
        ...(allowed('letters.inbox.view') ? [{ key: '/letters/referrals', icon: <SwapOutlined />, label: 'ارجاعات من' }] : []),
        ...((allowed('letters.type.internal') || allowed('letters.type.outgoing')) ? [{ key: '/letters/drafts', icon: <FileTextOutlined />, label: 'پیش‌نویس‌های من' }] : []),
        ...((allowed('letters.type.internal') || allowed('letters.type.outgoing')) ? [{ key: '/letters/new', icon: <EditOutlined />, label: 'نامه جدید' }] : []),
        ...((allowed('letters.registry.internal.view') || allowed('letters.registry.incoming.view') || allowed('letters.registry.outgoing.view')) ? [{ key: '/letters/registry', icon: <BookOutlined />, label: 'دبیرخانه' }] : []),
      ]
    }] : []),
    ...(allowed('tasks.view') ? [{
      key: 'tasks-group',
      icon: <CheckSquareOutlined />,
      label: 'مدیریت وظایف و پروژه',
      children: [
        { key: '/ptms/dashboard', icon: <DashboardOutlined />, label: 'مدیریت پروژه‌ها' },
        { key: '/ptms/tasks', icon: <UnorderedListOutlined />, label: 'مدیریت وظایف' },
        { key: '/ptms/risks', icon: <WarningOutlined />, label: 'مدیریت ریسک' },
        { key: '/ptms/documents', icon: <FileTextOutlined />, label: 'مستندات' },
      ]
    }] : []),
    { key: performanceMenuKey, icon: <TrophyOutlined />, label: 'ارزیابی عملکرد',
      className: 'portal-performance-menu', popupClassName: 'portal-performance-popup',
      children: performanceSections.map(section => ({
        ...section, className: 'portal-performance-section', popupClassName: 'portal-performance-popup',
      })),
    },
    ...(allowed('tickets.view') ? [{ key: '/tickets', icon: <CustomerServiceOutlined />, label: 'تیکت‌ها' }] : []),
    ...(allowed('contacts.view') ? [{ key: '/contacts', icon: <ContactsOutlined />, label: 'مخاطبین' }] : []),
    ...(allowed('sms.view') ? [{ key: '/sms', icon: <MessageOutlined />, label: 'پیامک' }] : []),
    ...(allowed('forms.view') ? [{
      key: 'forms-group', icon: <FormOutlined />, label: 'فرم‌های سازمانی', children: [
        { key: '/forms/inbox', icon: <InboxOutlined />, label: 'کارتابل فرم' },
        { key: '/forms/sent', icon: <SendOutlined />, label: 'ارسالی‌ها' },
        ...(allowed('forms.approve') ? [{ key: '/forms/approvals', icon: <CheckSquareOutlined />, label: 'تأییدات من' }] : []),
      ]
    }] : []),
    ...(allowed('reports.view') ? [{ key: '/reports', icon: <BarChartOutlined />, label: 'گزارشات' }] : []),
    ...(allowed('ai.view') ? [{ key: '/ai', icon: <RobotOutlined />, label: 'دستیار هوشمند' }] : []),
    ...(allowed('chat.view') ? [{ key: '/chat', icon: <MessageOutlined />, label: 'چت داخلی' }] : []),
    ...((allowed('positions.view')||allowed('users.view'))?[{key:'/org-chart',icon:<ApartmentOutlined/>,label:'چارت سازمانی'}]:[]),
    ...((allowed('settings.view')||allowed('company.view')||allowed('users.view')) ? [{ key: settingsLanding, icon: <SettingOutlined />, label: 'تنظیمات' }] : []),
  ]

  const getPageTitle = () => {
    const titles: Record<string, string> = {
      '/dashboard': 'داشبورد',
      '/letters': 'کارتابل نامه',
      '/letters/new': 'نامه جدید',
      '/letters/registry': 'دبیرخانه',
      '/letters/referrals': 'ارجاعات من',
      '/letters/sent': 'نامه‌های ارسالی من',
      '/letters/drafts': 'پیش‌نویس‌های من',
      '/tickets': 'تیکت‌ها',
      '/contacts': 'مخاطبین',
      '/sms': 'پیامک',
      '/forms': 'فرم‌های سازمانی',
      '/forms/inbox': 'کارتابل فرم',
      '/forms/sent': 'فرم‌های ارسالی',
      '/forms/approvals': 'تأییدات فرم',
      '/reports': 'گزارشات',
      '/ai': 'دستیار هوشمند',
      '/company': 'اطلاعات شرکت',
      '/chat': 'چت داخلی',
      '/users': 'مدیریت کاربران',
      '/settings': 'تنظیمات',
      '/org-chart': 'چارت سازمانی',
      '/settings/company': 'تنظیمات — اطلاعات شرکت',
      '/settings/users': 'تنظیمات — مدیریت کاربران',
      '/profile': 'پروفایل کاربری',
      '/ptms/dashboard': 'مدیریت پروژه‌ها',
      '/ptms/portfolio': 'سبد پروژه‌ها',
      '/ptms/projects': 'لیست پروژه‌ها',
      '/ptms/tasks/mine': 'وظایف من',
      '/ptms/tasks': 'مدیریت وظایف',
      '/ptms/risks': 'مدیریت ریسک',
      '/ptms/financial': 'مدیریت مالی',
      '/ptms/issues': 'مسائل و مشکلات',
      '/ptms/changes': 'درخواست تغییر',
      '/ptms/documents': 'مستندات پروژه',
      '/performance/me': 'عملکرد من',
      '/performance/tasks': 'وظایف من',
      '/performance/assignments': 'واگذاری وظایف',
      '/performance/reports': 'گزارش‌های من',
      '/performance/review': 'تأیید گزارش‌ها',
      '/performance/team': 'عملکرد کارکنان',
      '/performance/evaluations': 'ارزیابی دوره‌ای',
      '/performance/management-reports': 'گزارش‌های مدیریتی',
      '/performance/settings': 'تنظیمات ارزیابی',
    }
    return titles[pathname] || 'سامانه سازمانی'
  }

  const logout = () => {
    const releaseAcknowledgements=Object.keys(localStorage)
      .filter(key=>key.startsWith('portal-release-seen:'))
      .map(key=>[key,localStorage.getItem(key)] as const)
    localStorage.clear()
    releaseAcknowledgements.forEach(([key,value])=>{if(value!==null)localStorage.setItem(key,value)})
    navigate('/login')
  }

  return (
    <Layout className="portal-layout">
      <ReleaseNotesModal user={user} />
      <Sider
        className="portal-sidebar"
        collapsed={collapsed}
        collapsedWidth={narrowChart?58:80}
        trigger={null}
        width={230}
      >
        <div className="portal-sidebar-brand">
          {collapsed ? 'پرتال' : 'پرتال مدیریت پروژه پارس'}
        </div>
        <nav id="portal-sidebar-navigation" className="portal-sidebar-navigation" aria-label="منوی پرتال">
          <Menu
            className="portal-sidebar-menu"
            theme="dark"
            selectedKeys={[pathname.startsWith('/settings') ? settingsLanding : pathname]}
            openKeys={openMenuKeys}
            onOpenChange={changeOpenMenus}
            mode="inline"
            inlineIndent={14}
            items={menuItems}
            onClick={({ key }) => navigate(key)}
          />
        </nav>
        <button type="button" className="portal-sidebar-toggle" onClick={toggleSidebar}
          aria-controls="portal-sidebar-navigation" aria-expanded={!collapsed}
          aria-label={collapsed ? 'گسترش سایدبار' : 'جمع‌کردن سایدبار'}>
          <img src="/portal-mark.jpg" alt="" width="31" height="28" />
          {collapsed ? <LeftOutlined /> : <RightOutlined />}
        </button>
      </Sider>

      <Layout style={{ height: '100%', minWidth: 0, overflow: 'hidden' }}>
        <Header style={{
          background: '#fff', padding: narrowChart?'0 12px':'0 24px',
          height: 54, lineHeight: '54px',
          display: 'flex', alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 1px 4px rgba(0,0,0,0.1)',
          position: 'sticky', top: 0, zIndex: 100
        }}>
          {location.pathname !== '/dashboard' && (
                <h3 style={{ margin: 0, color: '#1677ff' }}>{getPageTitle()}</h3>
              )}
              {location.pathname === '/dashboard' && <div />}   
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <NotificationDropdown />
            <Dropdown menu={{
              items: [
                { key: 'profile', icon: <UserOutlined />, label: 'پروفایل', onClick: () => navigate('/profile') },
                { type: 'divider' },
                { key: 'logout', icon: <LogoutOutlined />, label: 'خروج', danger: true, onClick: logout },
              ]
            }}>
              <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Avatar src={user.avatarUrl} icon={<UserOutlined />} style={{ background: '#1677ff' }} />
                {!narrowChart&&<span>{user.fullName || 'کاربر'}</span>}
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content style={{ margin: '14px 16px 16px', minHeight: 0, overflowY: 'auto', overflowX: 'hidden' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  )
}
