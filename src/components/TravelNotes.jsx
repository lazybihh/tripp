// TravelNotes: Application module for components/TravelNotes.jsx.

import {
  FiMapPin,
  FiClock,
} from "react-icons/fi";

import "./TravelNotes.css";

import { useNavigate } from "react-router-dom";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/homeService";
import { useDestinations, destinationPath } from "../services/destinationService";
import { NoDestinations } from "./SharedUi";


// How many notes the section shows, and how many the admin editor allows.
export const NOTES_LIMIT = 3;

const TravelNotes = () => {
  const { t, list, on } = useContent(pageContentService);
  const { destinations, linkItems } = useDestinations();
  const notes = linkItems(list("home.notes.notes"), true).slice(0, NOTES_LIMIT);

  const navigate = useNavigate();
  // a card with a location opens that destination's page
  const linkProps = (destination) => ({
    role: "link",
    tabIndex: 0,
    style: { cursor: "pointer" },
    "aria-label": `Open ${destination.name}`,
    onClick: () => navigate(destinationPath(destination)),
    onKeyDown: (event) => { if (event.key === "Enter") navigate(destinationPath(destination)); },
  });
  if (destinations.length === 0 && on("home.notes.sec1")) return <NoDestinations />;

  return (
    on("home.notes.sec1") ? (<section className="travel-notes">

      {/* Decorative background */}
      <div className="notes-orb notes-orb-one"></div>
      <div className="notes-orb notes-orb-two"></div>

      {/* HEADER */}
      <div className="notes-header">

        <div>
          <div className="notes-eyebrow">
            <span></span>
            {t("home.notes.text1")}
          </div>

          <h2>
            {t("home.notes.text2")} <em>{t("home.notes.text3")}</em>
            
            
          </h2>
        </div>

        <div className="notes-intro">
         

         
        </div>

      </div>


      {/* NOTES WALL */}
      <div className="notes-wall">

        {/* SIDE LABEL */}
        <div className="notes-side-label">
          <span>{t("home.notes.text4")}</span>
          <strong>{t("home.notes.text5")}</strong>
        </div>


        {/* CARDS */}
        <div className="notes-grid">

          {notes.map((note, index) => (
            <article
              className={`travel-note note-${index + 1}`}
              key={note.id}
              {...linkProps(note.destination)}
            >

              {/* IMAGE */}
              <div className="note-image">

                <img
                  src={note.image}
                  alt={note.place}
                />

                <div className="note-image-overlay"></div>

                <div className="note-number">
                  {note.id}
                </div>

                <div className="note-place">
                  <FiMapPin />
                  {note.place}
                </div>

              </div>


              {/* PAPER */}
              <div className="note-paper">

                <div className="note-top">

                  <span>{note.date}</span>

              

                </div>


                <h3>
                  {note.title}
                </h3>

                <p>
                  {note.text}
                </p>


                <div className="note-bottom">

                  <div className="note-author">

                    <div className="author-circle">
                      {note.author.charAt(0)}
                    </div>

                    <div>
                      <strong>{note.author}</strong>

                      <span>{note.trip}</span>
                    </div>

                  </div>


                  <div className="note-time">
                    <FiClock />
                    {t("home.notes.text6")}
                  </div>

                </div>

              </div>

            </article>
          ))}

        </div>

      </div>


      {/* BOTTOM LINE */}
      <div className="notes-footer">

        <span>
          ✦
        </span>

        <p>
          {t("home.notes.text7")}
        </p>

        <div className="notes-footer-line"></div>

        <strong>
          03 / 12
        </strong>

      </div>

    </section>) : null
  );
};

export default TravelNotes;
