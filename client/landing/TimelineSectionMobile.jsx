import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./TimelineSectionMobile.css";

gsap.registerPlugin(ScrollTrigger);

const DEFAULT_TIMELINE_SECTIONS = [
  {
    key: "ongoing",
    buttonLabel: "Ongoing Line",
    badge: "ACTIVE CORE TRACK",
    title: "Ongoing Projects",
    items: [
      {
        id: "ong-1",
        year: "2026",
        type: "down",
        localIdx: 1,
        title: "Elle Challenge",
        subtitle: "Fight for one Trophy",
        highlight: "Clash of Elle",
        description:
          "Speed, power, and teamwork! An exciting Elle Challenge organized by Uva Wellassa University students.",
        image: "/timeline/5.jpg",
      },
      {
        id: "ong-2",
        year: "2026",
        type: "down",
        localIdx: 2,
        title: "Saruwath Dansala",
        subtitle: "Sharing kindness on Poya day",
        highlight: "Saruwath Dansala",
        description:
          "Organized by Uva Wellassa University students on this sacred Poya day",
        image: "/timeline/3.jpg",
      },
    ],
  },
  {
    key: "past",
    buttonLabel: "Explore Past",
    badge: "COMPLETED ARCHIVE",
    title: "Past Projects Archive",
    items: [
      {
        id: "past-1",
        year: "2025",
        type: "down",
        localIdx: 1,
        title: "Sip of Kindness",
        subtitle: "Warmth of Kottamalli Dansala",
        highlight: "Kottamalli Dansala",
        description:
          "A comforting Kottamalli Dansala organized by Uva Wellassa University students to share warmth and care.",
        image: "/timeline/6.jpg",
      },
      {
        id: "past-2",
        year: "2025",
        type: "down",
        localIdx: 2,
        title: "Akurata Rukulak 2022-2026",
        subtitle: "Empowering children in need through education",
        highlight: "Akurata Rukulak",
        description:
          "A charity project by Uva Wellassa University students to donate school supplies to children in need.",
        image: "/timeline/1.jpg",
      },
    ],
  },
  {
    key: "future",
    buttonLabel: "Explore Future",
    badge: "UPCOMING ROADMAP",
    title: "Future Projects Roadmap",
    items: [
      {
        id: "fut-1",
        year: "2027",
        type: "down",
        localIdx: 1,
        title: "Technology and Innovation Challenge",
        subtitle: "Innovate. Build. Inspire",
        highlight: "InnoSpark UWU",
        description:
          "A tech innovation competition by Uva Wellassa University students turning creative ideas into smart solutions.",
        image: "/timeline/7.jpg",
      },
      {
        id: "fut-2",
        year: "2027",
        type: "down",
        localIdx: 2,
        title: "Technology Career Fair",
        subtitle: "Where Talent Meets Tech",
        highlight: "TechBridge UWU",
        description:
          "A career fair connecting Uva Wellassa University students with leading tech companies and opportunities.",
        image: "/timeline/9.jpg",
      },
      {
        id: "fut-3",
        year: "2027",
        type: "down",
        localIdx: 3,
        title: "Aesthetic Program",
        subtitle: "Colors of Art & Soul",
        highlight: "KalaRasa UWU",
        description:
          "An aesthetic showcase by Uva Wellassa University students celebrating music, dance, drama, and creative arts.",
        image: "/timeline/8.jpg",
      },
    ],
  },
];

const GLITCH_CHARS = "!<>-_\\/[]{}=+*^?#01";

export default function TimelineSectionMobile({ sections = [] }) {
  const activeSections =
    sections && sections.length > 0 ? sections : DEFAULT_TIMELINE_SECTIONS;

  const sectionRef = useRef(null);
  const glowLineRef = useRef(null);
  const groupRefs = useRef({});
  const tabBtnRefs = useRef({});

  const [activeTab, setActiveTab] = useState("ongoing");
  const [displayTitle, setDisplayTitle] = useState("Ongoing Projects");
  const [isGlitching, setIsGlitching] = useState(false);
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 0, ready: false });

  const activeTabRef = useRef("ongoing");

  const updateMobilePill = () => {
    const btn = tabBtnRefs.current[activeTab];
    if (btn) {
      setPillStyle({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    }
  };

  useLayoutEffect(() => {
    updateMobilePill();
  }, [activeTab, activeSections]);

  useEffect(() => {
    window.addEventListener("resize", updateMobilePill);
    return () => window.removeEventListener("resize", updateMobilePill);
  }, [activeTab]);

  useEffect(() => {
    const secObj = activeSections.find((s) => s.key === activeTab);
    const targetText = secObj ? secObj.title : "Ongoing Projects";

    setIsGlitching(true);
    const state = { p: 0 };

    const tween = gsap.to(state, {
      p: 1,
      duration: 0.48,
      ease: "power2.out",
      onUpdate: () => {
        const count = Math.floor(state.p * targetText.length);
        const text =
          targetText.slice(0, count) +
          targetText
            .slice(count)
            .split("")
            .map((ch) =>
              ch === " "
                ? " "
                : GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)]
            )
            .join("");
        setDisplayTitle(text);
      },
      onComplete: () => {
        setDisplayTitle(targetText);
        setIsGlitching(false);
      },
    });

    return () => tween.kill();
  }, [activeTab, activeSections]);

  useEffect(() => {
    const mm = gsap.matchMedia();

    mm.add(
      "(max-width: 768px)",
      () => {
        if (glowLineRef.current) {
          gsap.fromTo(
            glowLineRef.current,
            { clipPath: "inset(0% 0% 100% 0% round 6px)" },
            {
              clipPath: "inset(0% 0% 0% 0% round 6px)",
              ease: "none",
              scrollTrigger: {
                trigger: ".iclub-tlm-track",
                start: "top 55%",
                end: "bottom 55%",
                scrub: 0.65,
              },
            }
          );
        }

        activeSections.forEach((sec) => {
          const groupEl = groupRefs.current[sec.key];
          if (!groupEl) return;

          ScrollTrigger.create({
            trigger: groupEl,
            start: "top 56%",
            end: "bottom 56%",
            onEnter: () => {
              if (activeTabRef.current !== sec.key) {
                activeTabRef.current = sec.key;
                setActiveTab(sec.key);
              }
            },
            onEnterBack: () => {
              if (activeTabRef.current !== sec.key) {
                activeTabRef.current = sec.key;
                setActiveTab(sec.key);
              }
            },
          });
        });

        const items = gsap.utils.toArray(".iclub-tlm-item");
        items.forEach((item) => {
          const dot = item.querySelector(".iclub-tlm-node-dot");
          const branch = item.querySelector(".iclub-tlm-branch-line");
          const year = item.querySelector(".iclub-tlm-year");
          const mediaCard = item.querySelector(".iclub-tlm-media-card");
          const connector = item.querySelector(".iclub-tlm-desc-connector");
          const descBox = item.querySelector(".iclub-tlm-desc-box");

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: item,
              start: "top 58%",
              toggleActions: "play none none reverse",
            },
          });

          tl.to(dot, {
            scale: 1,
            duration: 0.22,
            ease: "back.out(2.5)",
          })
            .to(
              branch,
              {
                scaleX: 1,
                duration: 0.24,
                ease: "power2.out",
              },
              "-=0.1"
            )
            .to(
              year,
              {
                opacity: 1,
                x: 0,
                duration: 0.28,
                ease: "power2.out",
              },
              "-=0.14"
            )
            .to(
              mediaCard,
              {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.38,
                ease: "back.out(1.5)",
              },
              "-=0.18"
            )
            .to(
              connector,
              {
                scaleY: 1,
                opacity: 1,
                duration: 0.24,
                ease: "power2.out",
              },
              "-=0.2"
            )
            .to(
              descBox,
              {
                opacity: 1,
                y: 0,
                scale: 1,
                duration: 0.36,
                ease: "back.out(1.4)",
              },
              "-=0.15"
            );
        });
      },
      sectionRef
    );

    return () => mm.revert();
  }, [activeSections]);

  const handleMobileTabClick = (key) => {
    setActiveTab(key);
    activeTabRef.current = key;
    const targetEl = groupRefs.current[key];
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const scrollToContact = () => {
    const contactEl = document.getElementById("contact");
    if (contactEl) {
      contactEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  const currentSecObj =
    activeSections.find((s) => s.key === activeTab) || activeSections[0];

  return (
    <section
      className={`iclub-tlm-wrapper section-mood-${activeTab}`}
      ref={sectionRef}
    >
      <div className="iclub-tlm-sticky-hud">
        <div className="iclub-tlm-header">
          <div className="iclub-tlm-header-left">
            <div className="iclub-tlm-pill-badge">
              <span className={`iclub-tlm-dot dot-mood-${activeTab}`}></span>
              <span>TIMELINE • {currentSecObj.badge}</span>
            </div>
            <h2
              className={`iclub-tlm-main-title ${
                isGlitching ? "tlm-glitch" : ""
              }`}
              data-text={displayTitle}
            >
              {displayTitle}
            </h2>
          </div>

          <div className="iclub-tlm-header-right">
            <span className="iclub-tlm-outline-title">Era of</span>
            <span className="iclub-tlm-solid-title">iClub</span>
          </div>
        </div>

        <div className="iclub-tlm-nav-dock">
          <span
            className={`iclub-tlm-nav-pill pill-mood-${activeTab} ${
              pillStyle.ready ? "ready" : ""
            }`}
            style={{
              left: `${pillStyle.left}px`,
              width: `${pillStyle.width}px`,
            }}
          />
          {activeSections.map((sec) => (
            <button
              key={sec.key}
              ref={(el) => (tabBtnRefs.current[sec.key] = el)}
              type="button"
              className={`iclub-tlm-switch-btn ${
                activeTab === sec.key ? "active" : ""
              }`}
              onClick={() => handleMobileTabClick(sec.key)}
            >
              {sec.buttonLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="iclub-tlm-track">
        <div className="iclub-tlm-line-base"></div>
        <div className="iclub-tlm-line-glow" ref={glowLineRef}></div>

        {activeSections.map((sec) => (
          <div
            key={sec.key}
            ref={(el) => (groupRefs.current[sec.key] = el)}
            className={`iclub-tlm-section-group group-${sec.key}`}
          >
            <div className="iclub-tlm-phase-divider">
              <span className="iclub-tlm-phase-diamond"></span>
              <span className="iclub-tlm-phase-tag">
                {sec.badge} • {sec.title}
              </span>
            </div>

            {sec.items.map((item, idx) => (
              <div className="iclub-tlm-item" key={item.id}>
                <div className={`iclub-tlm-node-dot dot-${sec.key}`}></div>
                <div className="iclub-tlm-branch-line"></div>

                <div className="iclub-tlm-content">
                  <div className="iclub-tlm-year-row">
                    <span className="iclub-tlm-year">{item.year}</span>
                    <span className="iclub-tlm-step-badge">
                      {String(idx + 1).padStart(2, "0")} /{" "}
                      {String(sec.items.length).padStart(2, "0")}
                    </span>
                  </div>

                  <div className="iclub-tlm-media-card">
                    <div className="iclub-tlm-portal-glow"></div>
                    <div className="iclub-tlm-img-box">
                      <img src={item.image} alt={item.title} loading="lazy" />
                      <div className="iclub-tlm-card-info">
                        <h4>{item.title}</h4>
                        <p>{item.subtitle}</p>
                      </div>
                    </div>
                  </div>

                  <div className="iclub-tlm-desc-connector"></div>

                  <div className="iclub-tlm-desc-box">
                    <div className="iclub-tlm-desc-tag">
                      <span className="iclub-tlm-desc-bullet"></span>
                      <span className="iclub-tlm-highlight">
                        {item.highlight}
                      </span>
                    </div>
                    <p className="iclub-tlm-desc-text">
                      <strong className="iclub-tlm-navy-text">
                        {item.title}:{" "}
                      </strong>
                      {item.description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}

        <div className="iclub-tlm-end-node" onClick={scrollToContact}>
          <div className="iclub-tlm-end-dot"></div>
          <div className="iclub-tlm-end-wrap">
            <img
              src="/Logo/ilogo.png"
              alt="iClub Logo"
              className="iclub-tlm-end-logo"
            />
            <div className="iclub-tlm-end-btn">
              <span>SCROLL TO Board</span>
              <div className="iclub-tlm-arrow-icon">&#8595;</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}