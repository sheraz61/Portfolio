# Sheraz Hussain Portfolio

Personal portfolio website showcasing software engineering projects, technical writing, and contact information.

Live Site: https://sheraz.site/

## Tech Stack

* Next.js
* React
* Tailwind CSS
* TypeScript

## Local Setup

To run this project locally:

1. Clone the repository
2. Run `npm install`
3. Run `npm run dev`
4. Open http://localhost:3000 in your browser

## Writing a Blog Post

Posts are Markdown files in `content/blog/`. There is no backend: the site turns them into pages at build time.

1. Create `content/blog/my-post-slug.md` (the file name becomes the URL `/blog/my-post-slug`):

   ```md
   ---
   title: "My post title"
   date: "2026-12-21"
   description: "One or two sentences for the card and search results."
   tags: ["System Design", "DDIA"]
   sections: ["ddia", "system-design"]   # ddia, system-design, backend, frontend, devops, other
   ddiaChapter: 3                          # only for DDIA notes
   cover: "/images/blog/my-post-slug/fig-01.png"
   draft: true                             # optional: shows locally, hidden on the live site
   ---

   Write here. Use ## and ### for headings and ```js fences for code.
   ```

2. Put images in `public/images/blog/my-post-slug/` and add them with `![alt text](/images/blog/my-post-slug/fig-01.png)`.
   A line of `*italic text*` right under an image becomes its caption.
3. Preview at `http://localhost:3000/blog/my-post-slug`, then commit and push. Vercel rebuilds and the post goes live.

## Contact

Email: hsheraz271@gmail.com
GitHub: https://github.com/sheraz61
LinkedIn: https://www.linkedin.com/in/hsheraz
