# X Creator Growth & Multilingual Content Toolkit

A small open-source, offline-first toolkit for independent creators who plan,
review, and format original content across time zones and languages. This is
a community project, not an official X product. It does not post, scrape,
automate replies, or require any credentials or AI API.

## Features

| Tool | What it does |
| --- | --- |
| `post_scheduler.py` | Convert a proposed posting time between IANA time zones, including DST |
| `analytics.py` | Calculate aggregate engagement from a CSV you supply |
| `hooks.json` | Twelve editable, original draft-hook templates |
| `content_planner.py` | Generate an editable daily CSV content plan |
| `post_formatter.py` | Clean whitespace while preserving multilingual text and punctuation |

## Web app (v1.1)

The five tools are also available in a static, browser-based dashboard in
[`docs/`](docs/). No Python installation is required to use a hosted copy,
no account or API key is needed, and user-entered data is processed locally
in the browser. The site includes a timezone converter, manual and CSV
analytics, a topic-customizable hook library, a 30-day planner with CSV
export, and Unicode-preserving post formatting.

To preview locally (requires Python only for this development server):

```sh
python -m http.server 8000 --directory docs
```

Open http://localhost:8000/ in a modern browser. JavaScript modules require
an HTTP(S) URL rather than opening `index.html` directly from disk.

For deployment, configure GitHub Pages to deploy from the main branch's
`/docs` folder. The static app does not need a backend or a build step.
The source remains MIT licensed. Browser time conversion uses IANA time
zone information available in your browser.

Run the web logic tests with Node.js 20 or newer:

```sh
node --test tests/web.test.mjs
```

## Quick start (Python CLI)

Install Python 3.10 or newer. From the repository directory:

```sh
python -m pip install -r requirements.txt
python post_scheduler.py 2027-01-01T20:30 --source Asia/Ho_Chi_Minh
python analytics.py examples/analytics_sample.csv
python content_planner.py --start 2027-01-01 --topic "AI agents" --topic "Creator tools" --days 30 --output plan.csv
python post_formatter.py draft.txt
python -m unittest discover -s tests -v
```

On systems where Python is named `python3`, substitute that command. For the
formatter, create your own UTF-8 text file named `draft.txt` first. It can also
read a draft from standard input. The planner refuses to overwrite an existing
output file, so choose a new filename when regenerating a plan.

### Scheduler

Enter the local time and source time zone. The defaults show Vietnam, New York,
Tokyo and São Paulo. Repeat `--target` to customize:

```sh
python post_scheduler.py 2027-01-01T20:30 --target Europe/London --target Asia/Tokyo
```

This converts time zones; it does not predict optimal posting windows or
guarantee engagement. For ambiguous DST times, select `--fold 0` or
`--fold 1`; nonexistent local times are rejected.

### Analytics

Supply a UTF-8 CSV with these integer columns:
`impressions,likes,replies,reposts,bookmarks`. Each row represents one post.
The included CSV is synthetic sample data, not account analytics. With the
sample, total impressions are 3,000, engagements are 80, and the aggregate
rate is 2.67%.

The rate is 100 × (likes + replies + reposts + bookmarks) / impressions,
calculated from totals, not an average of individual percentages. It is
undefined (JSON `null`) when impressions are zero. This is a custom metric,
not X's official measurement; it excludes clicks and other interactions.

### Content planner and hooks

The planner rotates your supplied topics and templates. Hooks are draft ideas,
not verified claims: review every suggestion, add your own evidence, and do
not present an experiment as completed unless it really happened. Feel free
to edit `hooks.json` to add topical formats. Nothing is automatically posted.

### Multilingual formatting

The formatter preserves Unicode characters in Vietnamese, English, Japanese,
Portuguese and other languages. It does not translate or enforce the X
character limit. The Unicode code-point count is informational; X may use a
different weighted count.

## Contributing

This is an early-stage community project. See [CONTRIBUTING.md](CONTRIBUTING.md)
for how to report reproducible bugs and propose improvements.

## Roadmap

- More customizable hook and planner templates
- Optional user-provided posting windows derived from historical analytics
- Improved multilingual localization tools (not yet implemented)
- Optional draft generation using an approved AI API, with explicit user review

## License

MIT. See [LICENSE](LICENSE).
