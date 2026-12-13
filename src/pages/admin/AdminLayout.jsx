// AdminLayout: Application module for pages/admin/AdminLayout.jsx.
import { Fragment, useEffect, useState } from "react";
import { Outlet, matchPath, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import {
  FiChevronDown,
  FiChevronRight,
  FiClipboard,
  FiCompass,
  FiExternalLink,
  FiFileText,
  FiGlobe,
  FiGrid,
  FiHeadphones,
  FiLayout,
  FiLogOut,
  FiMail,
  FiMap,
  FiMenu,
  FiNavigation,
  FiSettings,
  FiShield,
  FiStar,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { adminAuthService } from "../../services/authService";
import { settingsService } from "../../services/adminService";
import "./AdminLayout.css";

const ADMIN = "/admin-secret";

// The website pages the content editor can edit, in sidebar order.
export const contentPages = [
  { id: "home", label: "Home Page", icon: "🏠", path: "/" },
  { id: "explore", label: "Explore Page", icon: "🧭", path: "/explore" },
  { id: "destinations", label: "Destinations Page", icon: "🗺️", path: "/destinations" },
  { id: "about", label: "About Us Page", icon: "ℹ️", path: "/about-us" },
  { id: "faqs", label: "FAQs Page", icon: "❓", path: "/faqs" },
  { id: "guides", label: "Guides Page", icon: "📖", path: "/guides" },
  { id: "contact", label: "Contact Page", icon: "📞", path: "/contact" },
  { id: "wishlist", label: "Wishlist Drawer", icon: "❤️", path: "/" },
];

// The four pages of one destination. They need a destination id, so the sidebar opens them for the
// destination that is currently open, or sends the admin to the list to pick one.
const destinationSections = [
  { key: "content", name: "Content" },
  { key: "stays", name: "Stays" },
  { key: "transport", name: "Transport" },
  { key: "places", name: "Places & Activities" },
  { key: "recommendation", name: "Recommendation" },
];

export default function AdminLayout() {
  // RequireAdmin passes the logged-in administrator; only an owner sees the Administrators page
  const outlet = useOutletContext() || {};
  const admin = outlet.admin || null;
  const navigate = useNavigate();
  const location = useLocation();
  const [siteName, setSiteName] = useState("Travel");
  // below 900px the sidebar is an off-canvas drawer. It is remembered for the route it was opened
  // on, so navigating anywhere closes it without an extra effect.
  const [drawerPath, setDrawerPath] = useState("");
  const drawerOpen = drawerPath === location.pathname;
  const openDrawer = () => setDrawerPath(location.pathname);
  const closeDrawer = () => setDrawerPath("");

  // the brand in the sidebar follows Settings > Site Name
  useEffect(() => {
    const load = () => settingsService.get().then((s) => setSiteName(s.siteName));
    load();
    return settingsService.subscribe(load);
  }, []);

  // Escape closes the drawer
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKey = (event) => { if (event.key === "Escape") setDrawerPath(""); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const logout = async () => {
    await adminAuthService.logout();
    navigate("/admin-secret");
  };

  // destination currently open (…/destinations/:id/content|stays|transport|places)
  const destinationMatch = matchPath(`${ADMIN}/destinations/:id/:section`, location.pathname);
  const openDestinationId = destinationMatch && destinationMatch.params.id !== "new" ? destinationMatch.params.id : "";
  const activeSection = openDestinationId ? destinationMatch.params.section : "";

  const groups = [
    {
      id: "destinations",
      name: "Destinations",
      icon: FiMap,
      listPath: `${ADMIN}/destinations`,
      inside: location.pathname.startsWith(`${ADMIN}/destinations`) || location.pathname === `${ADMIN}/transport-coverage`,
      children: destinationSections.map((section) => ({
        key: section.key,
        name: section.name,
        active: activeSection === section.key,
        go: () => navigate(
          openDestinationId ? `${ADMIN}/destinations/${openDestinationId}/${section.key}` : `${ADMIN}/destinations`,
          openDestinationId ? undefined : { state: { section: section.key } }
        ),
      })),
    },
    {
      id: "content",
      name: "Content",
      icon: FiGlobe,
      inside: location.pathname.startsWith(`${ADMIN}/content`),
      children: [
        ...contentPages.map((page) => {
          const path = `${ADMIN}/content/${page.id}`;
          return { key: page.id, name: page.label, active: location.pathname === path, go: () => navigate(path) };
        }),
        // Plan Trip page banner per destination (pages/admin/AdminForm.jsx)
        { key: "form", name: "Plan Trip form", active: location.pathname === `${ADMIN}/content/form`, go: () => navigate(`${ADMIN}/content/form`) },
      ],
    },
  ];

  // a dropdown opens by itself when the current page is inside it. The admin can still open or
  // close it, and that choice is kept for the route they made it on.
  const [groupToggles, setGroupToggles] = useState({});
  const isExpanded = (group) => {
    const forRoute = groupToggles[location.pathname] || {};
    return group.id in forRoute ? forRoute[group.id] : Boolean(group.inside);
  };
  const toggle = (id, expanded) => setGroupToggles((current) => ({
    ...current,
    [location.pathname]: { ...(current[location.pathname] || {}), [id]: !expanded },
  }));

  // breadcrumb from the current route
  const crumbs = (() => {
    const path = location.pathname;

    if (path === `${ADMIN}/content`) return ["Website", "Website pages"];

    const contentPage = contentPages.find((page) => path === `${ADMIN}/content/${page.id}`);
    if (contentPage) return ["Website", contentPage.label];
    if (path === `${ADMIN}/content/form`) return ["Website", "Plan Trip form"];

    if (path === `${ADMIN}/destinations`) return ["Travel", "Destinations"];
    if (path === `${ADMIN}/destinations/new`) return ["Travel", "Destinations", "New destination"];
    if (destinationMatch) {
      const section = destinationSections.find((item) => item.key === destinationMatch.params.section);
      return ["Travel", "Destinations", section ? section.name : "Destination"];
    }
    if (path === `${ADMIN}/transport-coverage`) return ["Travel", "Transport coverage"];

    if (path === `${ADMIN}/bookings`) return ["Bookings & Customers", "Bookings"];
    if (path === `${ADMIN}/customers`) return ["Bookings & Customers", "Customers"];
    if (path === `${ADMIN}/reviews`) return ["Bookings & Customers", "Reviews"];

    if (path === `${ADMIN}/messages`) return ["Communication", "Messages"];
    if (path === `${ADMIN}/support`) return ["Communication", "Support"];

    if (path === `${ADMIN}/settings`) return ["Configuration", "Settings"];
    if (path === `${ADMIN}/planner-rules`) return ["Configuration", "Planner rules"];

    if (path === `${ADMIN}/administrators`) return ["Administration", "Administrators"];
    if (path === `${ADMIN}/policies`) return ["Administration", "Policies"];

    if (path === `${ADMIN}/dashboard`) return ["Overview", "Dashboard"];

    return ["Admin"];
  })();

  const menuItem = (item) => {
    const active = location.pathname === item.path;
    return (
      <button
        key={item.path}
        className={active ? "admin-menu-btn active" : "admin-menu-btn"}
        aria-current={active ? "page" : undefined}
        onClick={() => navigate(item.path)}
      >
        <item.icon aria-hidden="true" />
        <span>{item.name}</span>
      </button>
    );
  };

  const renderGroup = (group) => {
    const expanded = isExpanded(group);
    const listActive = group.listPath && location.pathname === group.listPath;
    const Icon = group.icon;
    return (
      <div className="admin-menu-group" key={group.id}>
        <div className="admin-menu-group-head">
          {/* Destinations: the label opens the master list, the arrow opens or closes the dropdown */}
          <button
            className={listActive ? "admin-menu-btn admin-menu-group-label active" : "admin-menu-btn admin-menu-group-label"}
            aria-expanded={expanded}
            aria-current={listActive ? "page" : undefined}
            onClick={() => {
              if (group.listPath) navigate(group.listPath);
              else toggle(group.id, expanded);
            }}
          >
            <Icon aria-hidden="true" />
            <span>{group.name}</span>
          </button>
          <button
            className="admin-menu-btn admin-menu-caret"
            aria-label={`${expanded ? "Collapse" : "Expand"} ${group.name}`}
            aria-expanded={expanded}
            onClick={() => toggle(group.id, expanded)}
          >
            {expanded ? <FiChevronDown aria-hidden="true" /> : <FiChevronRight aria-hidden="true" />}
          </button>
        </div>

        {expanded && (
          <div className="admin-submenu">
            {group.children.map((child) => (
              <button
                key={child.key}
                className={child.active ? "admin-menu-btn admin-submenu-btn active" : "admin-menu-btn admin-submenu-btn"}
                aria-current={child.active ? "page" : undefined}
                onClick={child.go}
              >
                {child.name}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const brandMark = (siteName || "T").trim().charAt(0).toUpperCase();
  const adminName = admin?.name || admin?.email || "Administrator";
  const adminRole = admin?.role === "owner" ? "Owner" : "Administrator";

  return (
    <div className="admin-layout">

      {/* SIDEBAR / DRAWER */}
      <aside id="admin-sidebar" className={drawerOpen ? "admin-sidebar open" : "admin-sidebar"}>

        <div className="admin-brand">
          <span className="admin-brand-mark" aria-hidden="true">{brandMark}</span>
          <span className="admin-brand-text">
            <strong>{siteName}</strong>
            <small>Admin console</small>
          </span>
          <button className="admin-drawer-close" aria-label="Close menu" onClick={closeDrawer}>
            <FiX aria-hidden="true" />
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin sections">

          <p className="admin-menu-heading">Overview</p>
          {menuItem({ name: "Dashboard", path: `${ADMIN}/dashboard`, icon: FiGrid })}

          <p className="admin-menu-heading">Travel</p>
          {renderGroup(groups[0])}
          {menuItem({ name: "Transport coverage", path: `${ADMIN}/transport-coverage`, icon: FiNavigation })}

          <p className="admin-menu-heading">Bookings &amp; Customers</p>
          {menuItem({ name: "Bookings", path: `${ADMIN}/bookings`, icon: FiClipboard })}
          {menuItem({ name: "Customers", path: `${ADMIN}/customers`, icon: FiUsers })}
          {menuItem({ name: "Reviews", path: `${ADMIN}/reviews`, icon: FiStar })}

          <p className="admin-menu-heading">Website</p>
          {menuItem({ name: "Website pages", path: `${ADMIN}/content`, icon: FiLayout })}
          {renderGroup(groups[1])}

          <p className="admin-menu-heading">Communication</p>
          {menuItem({ name: "Messages", path: `${ADMIN}/messages`, icon: FiMail })}
          {menuItem({ name: "Support", path: `${ADMIN}/support`, icon: FiHeadphones })}

          <p className="admin-menu-heading">Configuration</p>
          {menuItem({ name: "Settings", path: `${ADMIN}/settings`, icon: FiSettings })}
          {menuItem({ name: "Planner rules", path: `${ADMIN}/planner-rules`, icon: FiCompass })}

          {/* hiding the item is cosmetic; the server still decides who may open the page */}
          <Fragment>
            <p className="admin-menu-heading">Administration</p>
            {menuItem({ name: "Policies", path: `${ADMIN}/policies`, icon: FiFileText })}
            {admin?.role === "owner" && menuItem({ name: "Administrators", path: `${ADMIN}/administrators`, icon: FiShield })}
          </Fragment>

        </nav>

        {/* FOOTER */}
        <div className="admin-sidebar-footer">
          <button className="admin-menu-btn admin-sidebar-link" onClick={() => navigate("/")}>
            <FiExternalLink aria-hidden="true" />
            <span>Back to website</span>
          </button>
          <button className="admin-logout" onClick={logout}>
            <FiLogOut aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>

      </aside>

      {/* the drawer sits above this scrim, which closes it */}
      {drawerOpen && <button className="admin-scrim" aria-label="Close menu" onClick={closeDrawer} />}

      <div className="admin-column">

        {/* TOP BAR */}
        <header className="admin-topbar">
          <button
            className="admin-menu-toggle"
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            aria-controls="admin-sidebar"
            onClick={openDrawer}
          >
            <FiMenu aria-hidden="true" />
          </button>

          <nav className="admin-crumbs" aria-label="Breadcrumb">
            {crumbs.map((crumb, index) => (
              <Fragment key={`${crumb}-${index}`}>
                {index > 0 && <FiChevronRight className="admin-crumbs-sep" aria-hidden="true" />}
                {index === crumbs.length - 1
                  ? <span className="admin-crumbs-page" aria-current="page">{crumb}</span>
                  : <span className="admin-crumbs-section">{crumb}</span>}
              </Fragment>
            ))}
          </nav>

          <div className="admin-identity">
            <strong>{adminName}</strong>
            <small>{adminRole}</small>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <main className="admin-content">
          <Outlet context={{ admin }} />
        </main>

      </div>

    </div>
  );
}
