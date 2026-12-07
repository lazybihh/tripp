// BeforeYouGo: Application module for components/BeforeYouGo.jsx.
import {
  FiArrowUpRight,
  FiCheck,
} from "react-icons/fi";

import "./BeforeYouGo.css";
import { useContent } from "../hooks/useAsync";
import pageContentService from "../services/homeService";
import { DynIcon } from "./SharedUi";


// How many items the section shows, and how many the admin editor allows.
export const BEFORE_ITEMS_LIMIT = 4;

const BeforeYouGo = () => {
  const { t, list, on } = useContent(pageContentService);
  const beforeItems = list("home.before.beforeItems").slice(0, BEFORE_ITEMS_LIMIT);
  return (
    on("home.before.sec1") ? (<section className="before-go">
      <div className="before-go-container">

        {/* HEADER */}
        <div className="before-go-header">
          <div className="before-go-small-title">
            <span></span>
            {t("home.before.text1")}
            <span></span>
          </div>

          <h2>
            {t("home.before.text2")}
            <br />
            <em>{t("home.before.text3")}</em>
          </h2>

          <p>
            {t("home.before.text4")}
          </p>
        </div>

        {/* CARDS */}
        <div className="before-go-grid">
          {beforeItems.map((item) => (
            <article className="before-card" key={item.number}>

              <div className="before-card-top">
                <span className="before-number">
                  {item.number}
                </span>

                <div className="before-icon">
                  <DynIcon name={item.icon} />
                </div>

                <FiArrowUpRight className="before-arrow" />
              </div>

              <div className="before-card-content">

                <span className="before-tag">
                  {item.tag}
                </span>

                <h3>{item.title}</h3>

                <p>{item.text}</p>

                <div className="before-points">
                  {item.points.map((point) => (
                    <div className="before-point" key={point}>
                      <span>
                        <FiCheck />
                      </span>
                      {point}
                    </div>
                  ))}
                </div>

              </div>

            </article>
          ))}
        </div>

       

      </div>
    </section>) : null
  );
};

export default BeforeYouGo;