// App: Application module for App.jsx.
import { useEffect, useState } from "react";
import { Routes, Route, Navigate, Link, useLocation, useParams } from "react-router-dom";

import homeService from "./services/homeService";
import aboutService from "./services/aboutService";
import exploreService from "./services/exploreService";
import destinationsPageService from "./services/destinationsPageService";
import faqService from "./services/faqService";
import guidesService from "./services/guidesService";
import contactService from "./services/contactService";
import wishlistContentService from "./services/wishlistService";
import destinationService from "./services/destinationService";
import { API_MODE } from "./services/api";
import { useSiteSettings } from "./hooks/useSiteSettings";
import Navbar from "./components/Navbar";

import Home from "./pages/Home";
import PlaceDetail from "./pages/PlaceDetail";

import TravelFooter from "./components/TravelFooter";
import Explore from "./pages/Explore";
import TripPlan from "./pages/TripPlan";
import TripOptions from "./pages/TripOptions";
import CreateTrip from "./pages/CreateTrip";
import DestinationDetail from "./pages/DestinationDetail";

import WishlistDrawer from "./components/WishlistDrawer";
import { WishlistProvider } from "./context/WishlistContext";
import { AuthProvider } from "./context/AuthContext";
import RequireLogin from "./components/RequireLogin";
import RequireAdmin from "./components/RequireAdmin";

import Destinations from "./pages/Destinations";
import AccountLayout from "./components/AccountLayout";
import AccountOverview from "./pages/account/AccountOverview";
import AccountPayments from "./pages/account/AccountPayments";
import AccountProfile from "./pages/account/AccountProfile";
import AccountWishlist from "./pages/account/AccountWishlist";
import AccountSupport from "./pages/account/AccountSupport";
import BookingDetail from "./pages/account/BookingDetail";

import Signup from "./pages/Signup";
import Login from "./pages/Login";
import AboutUs from "./pages/About";
import Contact from "./pages/Contact";
import FAQs from "./pages/FAQs";
import Guides from "./pages/Guides";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsAndConditions from "./pages/TermsAndConditions";
import RefundPolicy from "./pages/RefundPolicy";
import Booking from "./pages/Booking";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminDestinations from "./pages/admin/AdminDestinations";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminMessages from "./pages/admin/AdminMessages";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminSupport from "./pages/admin/AdminSupport";
import AdminAdministrators from "./pages/admin/AdminAdministrators";
import AdminPolicies from "./pages/admin/AdminPolicies";
import AdminPlannerRules from "./pages/admin/AdminPlannerRules";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminHomeContent from "./pages/admin/AdminHomeContent";
import AdminExploreContent from "./pages/admin/AdminExploreContent";
import AdminDestinationsPageContent from "./pages/admin/AdminDestinationsPageContent";
import AdminAboutContent from "./pages/admin/AdminAboutContent";
import AdminFaqContent from "./pages/admin/AdminFaqContent";
import AdminGuidesContent from "./pages/admin/AdminGuidesContent";
import AdminContactContent from "./pages/admin/AdminContactContent";
import AdminWishlistContent from "./pages/admin/AdminWishlistContent";
import AdminForm from "./pages/admin/AdminForm";
import AdminWebsitePages from "./pages/admin/AdminWebsitePages";
import AdminDestinationForm from "./pages/admin/AdminDestinationForm";
import AdminDestinationContent from "./pages/admin/AdminDestinationContent";
import AdminRecommendation from "./pages/admin/AdminRecommendation";
import AdminDestinationStays from "./pages/admin/AdminDestinationStays";
import AdminDestinationTransport from "./pages/admin/AdminDestinationTransport";
import AdminTransportCoverage from "./pages/admin/AdminTransportCoverage";
import AdminDestinationPlaces from "./pages/admin/AdminDestinationPlaces";
import BookingSummary from "./pages/BookingSummary";
// =====================================================
// SCROLL TO TOP ON NEW PAGE
// =====================================================
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "auto",
    });
  }, [pathname]);

  return null;
};


// Old admin links (destinations/edit/:id and destinations/:id/details) now open the Content page.
const RedirectToDestinationContent = () => {
  const { id } = useParams();
  return <Navigate to={`/admin-secret/destinations/${id}/content`} replace />;
};


// =====================================================
// APP
// =====================================================
const AppRoutes = () => {
  const location = useLocation();

  const isAdminPage =
  location.pathname.startsWith("/admin-secret");
  

const hideFooter =
  location.pathname === "/signup" ||
  location.pathname === "/login" ||
  isAdminPage;


  // =====================================================
  // MAIN APP
  // =====================================================
  return (
    <WishlistProvider>

      <ScrollToTop />

       {!isAdminPage && <Navbar />}

      <Routes>

        {/* HOME */}
        <Route
          path="/"
          element={<Home />}
        />

        {/* EXPLORE */}
        <Route
          path="/explore"
          element={<Explore />}
        />

        {/* TRIP PLAN */}
        <Route
          path="/trip-plan"
          element={<TripPlan />}
        />

        <Route
          path="/trip-options"
          element={<TripOptions />}
        />

        {/* CREATE TRIP */}
        <Route
          path="/create-trip"
          element={<CreateTrip />}
        />

        {/* DESTINATION DETAIL */}
        <Route
          path="/destination/:id"
          element={<DestinationDetail />}
        />

        <Route
          path="/destinations/:slug"
          element={<DestinationDetail />}
        />

        {/* DESTINATIONS */}
        <Route
          path="/destinations"
          element={<Destinations />}
        />

       

        {/* SIGNUP */}
        <Route
          path="/signup"
          element={<Signup />}
        />

        {/* LOGIN */}
        <Route
          path="/login"
          element={<Login />}
        />

        {/* ABOUT */}
        <Route
          path="/about-us"
          element={<AboutUs />}
        />

        {/* CONTACT */}
        <Route
          path="/contact"
          element={<Contact />}
        />

        {/* FAQS */}
        <Route
          path="/faqs"
          element={<FAQs />}
        />

        {/* GUIDES */}
        <Route
          path="/guides"
          element={<Guides />}
        />

        {/* POLICIES */}
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
        <Route path="/refund-policy" element={<RefundPolicy />} />

        {/* ACCOUNT (customer login required) */}
        <Route element={<RequireLogin />}>
          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<AccountOverview />} />
            <Route path="bookings" element={<Booking />} />
            <Route path="bookings/:id" element={<BookingDetail />} />
            <Route path="payments" element={<AccountPayments />} />
            <Route path="profile" element={<AccountProfile />} />
            <Route path="wishlist" element={<AccountWishlist />} />
            <Route path="support" element={<AccountSupport />} />
          </Route>
        </Route>

        {/* old links */}
        <Route path="/booking" element={<Navigate to="/account/bookings" replace />} />
        <Route path="/register" element={<Navigate to="/signup" replace />} />

        {/* guest who verified the mobile number used at checkout */}
        <Route path="/booking-status/:id" element={<BookingDetail guest />} />

        {/* ADMIN */}
        <Route path="/admin-secret">
          <Route index element={<AdminLogin />} />

          {/* everything below needs an administrator login (checked by the server) */}
          <Route element={<RequireAdmin />}>
          <Route element={<AdminLayout />}>
            <Route
              path="dashboard"
              element={<AdminDashboard />}
            />
            <Route
              path="destinations"
              element={<AdminDestinations />}
            />
            <Route path="destinations/new" element={<AdminDestinationForm />} />
            <Route path="destinations/:id/content" element={<AdminDestinationContent />} />
            <Route path="destinations/:id/recommendation" element={<AdminRecommendation />} />
            <Route path="destinations/:id/stays" element={<AdminDestinationStays />} />
            <Route path="destinations/:id/transport" element={<AdminDestinationTransport />} />
            <Route path="transport-coverage" element={<AdminTransportCoverage />} />
            <Route path="destinations/:id/places" element={<AdminDestinationPlaces />} />
            <Route path="destinations/edit/:id" element={<RedirectToDestinationContent />} />
            <Route path="destinations/:id/details" element={<RedirectToDestinationContent />} />
            <Route path="bookings" element={<AdminBookings />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="reviews" element={<AdminReviews />} />
            <Route path="messages" element={<AdminMessages />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="support" element={<AdminSupport />} />
            <Route path="administrators" element={<AdminAdministrators />} />
            <Route path="policies" element={<AdminPolicies />} />
            <Route path="planner-rules" element={<AdminPlannerRules />} />
            <Route path="content" element={<AdminWebsitePages />} />
            <Route path="content/home" element={<AdminHomeContent />} />
            <Route path="content/explore" element={<AdminExploreContent />} />
            <Route path="content/destinations" element={<AdminDestinationsPageContent />} />
            <Route path="content/about" element={<AdminAboutContent />} />
            <Route path="content/faqs" element={<AdminFaqContent />} />
            <Route path="content/guides" element={<AdminGuidesContent />} />
            <Route path="content/contact" element={<AdminContactContent />} />
            <Route path="content/wishlist" element={<AdminWishlistContent />} />
            <Route path="content/form" element={<AdminForm />} />
            {/* the admin Trips section was removed; old bookmarks go to the dashboard */}
            <Route path="trips/*" element={<Navigate to="/admin-secret/dashboard" replace />} />
          </Route>
          </Route>
        </Route>
  <Route
  path="/booking-summary"
  element={<BookingSummary />}
/>
<Route
  path="/place/:destinationId/:placeId"
  element={<PlaceDetail />}
/>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>


      {/* =================================================
          FOOTER
          Signup + Login par hide rahega
      ================================================= */}
      {!hideFooter && <TravelFooter />}


      {/* WISHLIST */}
      <WishlistDrawer />

    </WishlistProvider>
  );
};

// Any URL that matches no route lands here instead of a blank page.
const NotFoundPage = () => (
  <main className="destination-not-found">
    <div className="not-found-content">
      <span className="not-found-number">404</span>
      <h1>Page not found</h1>
      <p>We couldn't find the page you're looking for.</p>
      <Link to="/" className="not-found-btn">Back to home</Link>
    </div>
  </main>
);

// With a server (VITE_API_URL) the content and destinations are loaded once at start.
// Without one the site runs on browser storage and starts immediately.
const App = () => {
  const settings = useSiteSettings();
  const [status, setStatus] = useState(API_MODE ? "loading" : "ready");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  const initialize = () => Promise
      .all([homeService.init(), aboutService.init(), exploreService.init(), destinationsPageService.init(), faqService.init(), guidesService.init(), contactService.init(), wishlistContentService.init(), destinationService.init()])
      .then((failures) => {
        const problems = failures.filter(Boolean);
        setWarning(problems.length
          ? `Live data could not be fully loaded. Showing saved or default content instead. ${problems.join(" ")}`
          : "");
        setStatus("ready");
      })
      .catch((err) => {
        setError(err.message);
        setStatus("error");
      });

  const load = () => {
    setStatus("loading");
    setError("");
    initialize();
  };

  useEffect(() => {
    initialize();
  }, []);

  useEffect(() => {
    if (settings.siteName) document.title = settings.siteName;
  }, [settings.siteName]);

  if (status === "loading") {
    return <div role="status" style={{ padding: "80px 20px", textAlign: "center" }}>Loading...</div>;
  }

  if (status === "error") {
    return (
      <div role="alert" style={{ padding: "80px 20px", textAlign: "center" }}>
        <p>{error || "Could not load the website."}</p>
        <button type="button" onClick={load}>Try again</button>
      </div>
    );
  }

  return (
    <AuthProvider>
      {warning && (
        <div role="alert" style={{ padding: "12px 20px", textAlign: "center", background: "#fff4e5" }}>
          <span>{warning}</span>{" "}
          <button type="button" onClick={load}>Retry</button>
        </div>
      )}
      <AppRoutes />
    </AuthProvider>
  );
};

export default App;
