// AdminWebsitePages: the landing page for Website > Website pages.
// Lists the nine editable website pages as cards; each links to its existing editor and its public page.
// Presentation only: no content key, service call or editor is touched here.
import { Link } from "react-router-dom";
import { FiEdit3, FiExternalLink } from "react-icons/fi";
import "./AdminWebsitePages.css";

const ADMIN_CONTENT = "/admin-secret/content";

// preview is null where the page has no public URL of its own
const pages = [
  {
    id: "home",
    name: "Homepage",
    description: "Hero banner and video, travel moods, popular destinations, the travel tape, little detours, stays, notes and the before-you-go list.",
    editTo: `${ADMIN_CONTENT}/home`,
    previewTo: "/",
  },
  {
    id: "explore",
    name: "Explore",
    description: "Hero image and copy, featured destinations, trending and curated section headings, search placeholder and empty results text.",
    editTo: `${ADMIN_CONTENT}/explore`,
    previewTo: "/explore",
  },
  {
    id: "destinations",
    name: "Destinations",
    description: "Atlas intro headline, destination index labels, starting-from text and the collection copy.",
    editTo: `${ADMIN_CONTENT}/destinations`,
    previewTo: "/destinations",
  },
  {
    id: "about",
    name: "About Us",
    description: "Hero copy, story paragraphs, stats, values, banner images and the closing call to action.",
    editTo: `${ADMIN_CONTENT}/about`,
    previewTo: "/about-us",
  },
  {
    id: "faqs",
    name: "FAQs",
    description: "FAQ items and categories, hero image, search placeholder, help copy and the still-have-questions block.",
    editTo: `${ADMIN_CONTENT}/faqs`,
    previewTo: "/faqs",
  },
  {
    id: "guides",
    name: "Guides",
    description: "Guide cards and categories, featured guide, travel tip block and the call-to-action copy.",
    editTo: `${ADMIN_CONTENT}/guides`,
    previewTo: "/guides",
  },
  {
    id: "contact",
    name: "Contact",
    description: "Hero copy, contact details and the message form labels.",
    editTo: `${ADMIN_CONTENT}/contact`,
    previewTo: "/contact",
  },
  {
    id: "wishlist",
    name: "Wishlist drawer",
    description: "Drawer title, empty message and the saved-place labels. The drawer opens over any page, so it has no URL of its own.",
    editTo: `${ADMIN_CONTENT}/wishlist`,
    previewTo: null,
  },
  {
    id: "form",
    name: "Plan Trip banner",
    description: "The image or video banner at the top of the Plan Trip page, chosen per destination. No banner means the default one.",
    editTo: `${ADMIN_CONTENT}/form`,
    previewTo: "/trip-plan",
  },
];

export default function AdminWebsitePages() {
  return (
    <div className="website-pages-page">
      <header className="website-pages-header">
        <div>
          <h1>Website pages</h1>
          <p>
            Every page whose text, images and links customers see on the website. Pick a page to edit it, or open
            the live page to check how it reads.
          </p>
        </div>
        <span className="website-pages-count">{pages.length} pages</span>
      </header>

      <div className="website-pages-grid">
        {pages.map((page) => (
          <article className="website-card" key={page.id}>
            <h2>{page.name}</h2>
            <p className="website-card-description">{page.description}</p>
            <div className="website-card-actions">
              <Link className="website-card-btn is-primary" to={page.editTo}>
                <FiEdit3 aria-hidden="true" />
                Edit
              </Link>
              {page.previewTo && (
                <a
                  className="website-card-btn"
                  href={page.previewTo}
                  target="_blank"
                  rel="noreferrer"
                >
                  <FiExternalLink aria-hidden="true" />
                  Open page
                </a>
              )}
            </div>
            {!page.previewTo && <p className="website-card-note">No public URL: this opens as a drawer on the site.</p>}
          </article>
        ))}
      </div>
    </div>
  );
}
