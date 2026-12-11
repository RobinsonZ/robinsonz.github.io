import { useRef } from "react";

const MAX_TILT = 10; // degrees
const EASE_OUT = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// Tilt an image toward a pointer at (x, y), each -0.5 to 0.5 across the
// tracked area, and shift its shadow the other way. Side-to-side turns read
// weaker on tall images, so they turn further in proportion.
function applyTilt(img, x, y) {
  const stretch = Math.max(1, img.offsetHeight / img.offsetWidth);
  const { style } = img;
  style.setProperty("--rx", `${-y * MAX_TILT * 2}deg`);
  style.setProperty("--ry", `${x * MAX_TILT * 2 * stretch}deg`);
  style.setProperty("--sx", `${-x * 8}px`);
  style.setProperty("--sy", `${-y * 8}px`);
}

// Pointer handlers that tilt every image getImages() returns toward the
// pointer over the element they're attached to. Each image turns by how far
// the pointer is from its own center, relative to the whole area, so a row of
// images fans toward the pointer; a lone image just follows it. Mouse only,
// and nothing moves with reduced motion.
function useTilt(getImages) {
  const frame = useRef(0);
  const later = (fn) => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(fn);
  };
  const clamp = (n) => Math.max(-0.5, Math.min(0.5, n));

  return {
    onPointerMove(e) {
      if (e.pointerType !== "mouse") return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const area = e.currentTarget.getBoundingClientRect();
      const { clientX, clientY } = e;
      later(() => {
        const y = clamp((clientY - area.top) / area.height - 0.5);
        for (const img of getImages()) {
          // The image's wrapper isn't transformed, so its box is stable.
          const box = img.parentElement.getBoundingClientRect();
          const x = clamp((clientX - box.left - box.width / 2) / area.width);
          applyTilt(img, x, y);
        }
      });
    },
    onPointerLeave() {
      later(() => {
        for (const img of getImages()) applyTilt(img, 0, 0);
      });
    },
  };
}

// An image that swivels a little in 3D toward the pointer, with a soft shadow
// that shifts the other way so it seems to lift off the page; both ease back
// when the pointer leaves.
//   className:      size and fit of the image itself
//   frameClassName: layout of the wrapper (margins, stacking)
//   imgRef:         pass to drive the tilt from outside (see Covers) instead
//                   of from the pointer over this image alone
//   width, height:  the image's pixel size, so its box is known before it loads
function TiltImage({
  src,
  alt,
  width,
  height,
  className = "",
  frameClassName = "",
  frameStyle,
  imgRef,
}) {
  const own = useRef(null);
  const handlers = useTilt(() => [own.current]);

  return (
    <div
      className={`group shrink-0 [perspective:500px] ${frameClassName}`}
      style={frameStyle}
      {...(imgRef ? {} : handlers)}
    >
      <img
        ref={imgRef ?? own}
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading="lazy"
        className={`block ${className} transition-[transform,box-shadow] duration-700 ${EASE_OUT} group-hover:duration-200`}
        style={{
          transform: "rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))",
          boxShadow:
            "var(--sx, 0px) calc(var(--sy, 0px) + 3px) 10px rgb(0 0 0 / 0.18)",
        }}
      />
    </div>
  );
}

// Fixed height; width follows each book's own proportions, so nothing is
// cropped.
const bookCover = "h-30 w-auto";

// A plain cover image, e.g. a book jacket.
function Cover({ src, alt }) {
  return <TiltImage src={src} alt={alt} className={bookCover} />;
}

// Several covers in a row, e.g. a series: side by side from sm up; on phones
// they overlap, first one in front, with a thin edge in the page color to
// keep them apart. The whole row tracks the pointer, each cover turning
// toward it, so the set fans toward the pointer.
function Covers({ covers }) {
  const imgs = useRef([]);
  const handlers = useTilt(() => imgs.current.filter(Boolean));

  return (
    <div className="group flex sm:gap-2" {...handlers}>
      {covers.map(({ src, alt }, i) => (
        <TiltImage
          key={src}
          src={src}
          alt={alt}
          imgRef={(el) => {
            imgs.current[i] = el;
          }}
          className={`${bookCover} outline-2 outline-bg sm:outline-0`}
          frameClassName={`relative ${i > 0 ? "-ml-14 sm:ml-0" : ""}`}
          frameStyle={{ zIndex: covers.length - i }}
        />
      ))}
    </div>
  );
}

// A wide image, e.g. an article's illustration.
function Thumb({ src, alt }) {
  return (
    <TiltImage
      src={src}
      alt={alt}
      className="w-36 aspect-[3/2] object-cover"
    />
  );
}

// A square album cover.
function Sleeve({ src, alt }) {
  return <TiltImage src={src} alt={alt} className="size-24 object-cover" />;
}

// A painting, shown whole at the width of an album sleeve.
function Painting({ src, alt, width, height }) {
  return (
    <TiltImage
      src={src}
      alt={alt}
      width={width}
      height={height}
      className="w-24 h-auto"
    />
  );
}

// Books, albums, essays, sites, anything. Newest first.
//   title: the work's name (italicized). If href is given, the name and the
//          picture both link there.
//   by:    author, artist, etc.
//   kind:  short gray tag, e.g. "novel", "album", "essay"
//   media: optional image or anything rich, shown to the right: <Cover />,
//          <Covers /> for a series, <Sleeve /> for an album, <Thumb /> for
//          a wide image, <Painting /> for a painting, or any JSX
const collectionItems = [

  {
    title: "The New Way Things Work",
    by: "David Macaulay",
    kind: "illustrated book",
    media: (
      <Cover
        src="/covers/the-new-way-things-work.jpg"
        alt="Cover of The New Way Things Work"
      />
    ),
  },
  {
    title: "The Art of Doing Science and Engineering",
    by: "Richard Hamming",
    kind: "book",
    media: (
      <Cover
        src="/covers/the-art-of-doing-science-and-engineering.jpg"
        alt="Cover of the Stripe Press edition of The Art of Doing Science and Engineering"
      />
    ),
  },
  {
    title: "I Love My Computer",
    by: "Ninajirachi",
    kind: "album",
    media: (
      <Sleeve
        src="/covers/i-love-my-computer.jpg"
        alt="Cover of I Love My Computer"
      />
    ),
  },
  {
    title: "Unsong",
    by: "Scott Alexander",
    kind: "novel",
    media: <Cover src="/covers/unsong.jpg" alt="Cover of Unsong" />,
  },
  {
    title: "Red Plenty",
    by: "Francis Spufford",
    kind: "novel",
    media: <Cover src="/covers/red-plenty.jpg" alt="Cover of Red Plenty" />,
  },
  {
    title: "I Saw the Figure 5 in Gold",
    by: "Charles Demuth",
    kind: "painting",
    href: "https://www.metmuseum.org/art/collection/search/488315",
    media: (
      <Painting
        src="/covers/i-saw-the-figure-5-in-gold.jpg"
        alt="I Saw the Figure 5 in Gold by Charles Demuth"
        width={384}
        height={464}
      />
    ),
  },
  {
    title: "Teixcalaan",
    by: "Arkady Martine",
    kind: "novel series",
    media: (
      <Covers
        covers={[
          {
            src: "/covers/a-memory-called-empire.jpg",
            alt: "Cover of A Memory Called Empire",
          },
          {
            src: "/covers/a-desolation-called-peace.jpg",
            alt: "Cover of A Desolation Called Peace",
          },
        ]}
      />
    ),
  },

  {
    title: "Skunk Works",
    by: "Ben R. Rich and Leo Janos",
    kind: "memoir",
    media: <Cover src="/covers/skunk-works.jpg" alt="Cover of Skunk Works" />,
  },
  {
    title: "Terra Ignota",
    by: "Ada Palmer",
    kind: "novel series",
    media: (
      <Covers
        covers={[
          {
            src: "/covers/too-like-the-lightning.jpg",
            alt: "Cover of Too Like the Lightning",
          },
          {
            src: "/covers/seven-surrenders.jpg",
            alt: "Cover of Seven Surrenders",
          },
          {
            src: "/covers/the-will-to-battle.jpg",
            alt: "Cover of The Will to Battle",
          },
          {
            src: "/covers/perhaps-the-stars.jpg",
            alt: "Cover of Perhaps the Stars",
          },
        ]}
      />
    ),
  },
];

// Every image the collection shows, for the homepage to preload.
export const collectionImages = collectionItems.flatMap(({ media }) =>
  media?.props.covers
    ? media.props.covers.map((c) => c.src)
    : media?.props.src
      ? [media.props.src]
      : [],
);

function CollectionItem({ title, by, kind, href, media }) {
  return (
    <li className="mb-8 flex gap-4">
      <div className="flex-1">
        <p>
          <cite>{href ? <a href={href}>{title}</a> : title}</cite>
          {by && <>, {by}</>}
        </p>
        {kind && <p className="text-sm text-muted">{kind}</p>}
      </div>
      {/* Media sits on the right, against the page edge. */}
      {media && (
        <div className="flex shrink-0 justify-end">
          {href ? (
            <a href={href} className="block no-underline">
              {media}
            </a>
          ) : (
            media
          )}
        </div>
      )}
    </li>
  );
}

export default function Collection() {
  return (
    <>
      <ul className="mt-6">
        {collectionItems.map((item) => (
          <CollectionItem key={item.title} {...item} />
        ))}
      </ul>
    </>
  );
}
