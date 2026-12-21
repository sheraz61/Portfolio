---
title: "Why Your Bank App and Your Company’s Sales Report Run on Completely Different Systems"
date: "2026-09-11"
description: "Breaking down transactional vs. analytical workloads: why systems of record separate from reporting engines, and how HTAP attempts to bridge the gap."
tags: ["Databases","OLTP & OLAP","Data Engineering","System Design"]
sections: ["ddia","system-design"]
ddiaChapter: 1
cover: "/images/blog/why-your-bank-app-and-your-companys-sales-report-run-on-completely-different-systems/fig-01.png"
---

Your bank checks your balance in under a second. A supermarket chain can spend ten minutes figuring out which city sold the most ice cream last summer. Both are pulling numbers out of a database. Neither system could survive doing the other’s job.

![](/images/blog/why-your-bank-app-and-your-companys-sales-report-run-on-completely-different-systems/fig-01.png)

I started reading Designing Data-Intensive Applications by Martin Kleppmann this week, and that gap between the ATM and the sales report is the first thing the book made me actually understand instead of just accept.

The book opens with a line from economist Thomas Sowell that I have not been able to stop thinking about since.

> There are no solutions, there are only trade-offs. You try to get the best trade-off you can get, and that is all you can hope for.

Every choice you are about to read below comes back to that one sentence. Nobody builds the perfect system. They build the system that gives up the right things.

## What Actually Makes an Application Data-Intensive

Start with a question most people never stop to ask. What actually makes a piece of software count as **data-intensive**.

If your app has a handful of users and a small amount of information, a spreadsheet does the job. Nobody needs Kafka to track forty customer orders. But the moment your data grows past what one person can eyeball, and the moment thousands of requests start hitting your system at once, something shifts. The hard part of your job stops being clever computation and becomes something else entirely, storing data reliably, finding the right piece of it fast, moving it between systems, and making sense of years of it later. That shift is what makes something data-intensive. Compare that to a compute-intensive problem, like a massive scientific calculation, where the real fight is splitting the math across enough machines. Different fight, different tools, different architecture.

## The Five Building Blocks of a Data-Intensive System

Here is where it gets interesting. Once your system does become data-intensive, it almost never runs on just one piece of technology. It leans on five different building blocks, and once you learn to spot them, you start seeing them in every app you use.

A **database** stores data so you, or some other part of the system, can find it again later. A **cache** remembers the answer to an expensive question so the next person asking doesn’t have to wait. A **search index** lets someone find what they want by typing a keyword instead of knowing exactly where to look. **Stream processing** reacts to something the instant it happens. **Batch processing** waits, collects a mountain of data, and crunches through all of it at once on a schedule.

Picture an online store for a second. A database holds the customers, the products, the orders. A cache remembers which products get looked up constantly so the site doesn’t hammer the database every time. A search index is what lets you type “running shoes size 9” and get something useful back. Stream processing notices the second your payment clears and fires off a confirmation email. Batch processing runs overnight and turns three months of sales into a report someone reads Monday morning. Five different jobs, five different tools, one product.

## Frontend vs Backend, and Why They Are Not the Same Job

Now here’s something that changed how I think about the word backend. I used to picture the frontend and the backend as two halves of the same coin. They are not even playing the same game.

The frontend only ever has to think about one person. You open your profile, you see your name, your photo, your posts. That’s it, that’s the whole job, serve the one screen for the one person looking at it. The backend has no such luxury. It might be answering a million versions of that same request at the exact same moment, from a million different people, while also talking to other services behind the scenes that the user never sees.

A backend service is usually reachable over HTTP or WebSocket, and it’s mostly application code that reads and writes to one or more databases, often while also talking to caches or message queues, the stuff Kleppmann groups together as **data infrastructure**. And here’s the detail that actually surprised me. That application code is usually stateless. The second it finishes answering your request, it forgets you exist. It doesn’t remember what you just asked, doesn’t remember who you are. Anything that needs to stick around has to live somewhere permanent, either on your device or inside that server-side infrastructure. That sounds like a weakness until you realize it’s the whole trick. Because the backend forgets you the moment it’s done, a company can run the exact same code on a hundred different servers, and it doesn’t matter which one answers your next request, because none of them were relying on memory in the first place.

![](/images/blog/why-your-bank-app-and-your-companys-sales-report-run-on-completely-different-systems/fig-02.png)

## From One Database to Two Different Worlds

A small application can get away with being one big block of code talking to one database, and honestly, it should. But growth changes the math. More users, more data, more services needing to talk to each other, more different kinds of questions being asked of the same information, and eventually one database sitting alone can’t carry all of it anymore. This is exactly the fork in the road where most serious systems split into two very different worlds.

Operational systems and analytical systems.

## OLTP: The World of Right Now

Go back to the ATM for a second, because it’s the perfect example of an operational system. You put your card in, you ask for your balance, the system finds your one account and gives you one number. That’s called a point query, a fast lookup of a small number of records using a key you already know. Find account 123456. Find order 50091. No scanning, no guessing, straight to the answer.

This is the world of OLTP, online transaction processing. Records get created, changed, and deleted constantly, driven directly by what users are doing right now. Someone places an order. Someone updates their address. Someone’s payment goes through and their balance changes. All of it needs to happen in milliseconds, because nobody is willing to stare at a loading screen after tapping checkout.

The word **transaction** is a bit of a fossil here. It comes from the earliest days of banking systems, when a transaction really did mean money moving from one place to another. The word stuck around long after databases outgrew banking, and today it just means a group of reads and writes bundled together as one logical unit, all or nothing.

There’s a reason you’re never handed direct SQL access to your bank’s production database. If every customer could write their own queries, someone would eventually try to peek at another account, and someone else would accidentally write a query so heavy it slows the system down for every other customer at the same moment. So the application controls exactly what you’re allowed to ask for, and nothing more.

## OLAP: The World of What Happened Over Time

Now leave the ATM and walk into the head office of a supermarket chain, because this is where the story flips.

A regional manager doesn’t want one account balance. She wants to know how much the chain sold across every city over the last three years, which products actually made money, which stores are quietly declining. That’s not a point query, that’s a scan across millions, sometimes billions, of records, followed by a pile of math on top of them.

This is OLAP, online analytical processing, and it runs on the opposite logic from OLTP. Speed stops being the main concern. A query might take a few seconds, a few minutes, occasionally longer, and that’s fine, because nobody’s staring at a loading spinner waiting to check out. What matters instead is depth. Not what is happening this second, but what happened over time, and what that history is trying to tell you.

Analysts get a freedom that everyday users of an OLTP system never do. They can write their own SQL by hand, or point a tool like Tableau, Looker, or Power BI at the data and build a query visually. Kleppmann even admits the word online in OLAP is a little vague. It most likely just means analysts get to explore the data live and interactively, instead of only ever reading a fixed, pre-baked report someone handed them.

## OLTP vs OLAP, Side by Side

Put the two side by side and the whole picture clicks. OLTP is about doing, fast, small, current actions that keep a business running minute to minute. OLAP is about understanding, slow, heavy, historical digging that tells a business what to do next. One handles lots of tiny queries. The other handles a handful of very expensive ones. One shows you where things stand right now. The other shows you how you got here.

## The Trouble With Having Dozens of OLTP Systems

Here’s a detail from the book that made the whole warehouse idea click for me. A large company doesn’t run one OLTP system, it runs dozens of them, sometimes hundreds. One system powers the customer-facing website, while a separate one runs the checkout counters in physical stores. A third tracks inventory in the warehouse, and a fourth plans delivery routes for trucks on the road. Somewhere in there is a system for managing suppliers, and one more for handling employee records. Each one is built to do its own job well, and none of them was built to answer a question that spans all of them at once.

Now put yourself in the shoes of a business analyst who wants one answer, say, total revenue by city last quarter. That number doesn’t live in any single one of those systems. It’s scattered across several of them, and pulling it together means querying each one separately and stitching the results by hand. The book has a name for this mess, **data silos**, information trapped in separate systems that were never designed to talk to each other.

Querying those OLTP systems directly to get that answer causes a second problem on top of the first. Analytical queries are expensive by nature, they scan huge amounts of data, and running one directly against a live OLTP system risks slowing it down for every real customer trying to use it at that same moment. Some of these systems even sit on a separate, locked-down network specifically so nobody can query them directly by accident. Ask one person to record every transaction accurately and also serve custom reports to analysts on demand, and both jobs get worse. That’s the actual problem a data warehouse was built to solve.

## Data Warehouses: One Place Built Just for Analysis

Back in the late 1980s and early 1990s, companies started pulling their analytics workload out of their OLTP systems entirely and running it on a separate database instead. That separate database is called a **data warehouse**, and the idea behind it is almost boring in how simple it sounds. Give analysts their own space to dig through data as much as they want, without ever touching the systems customers depend on.

Getting data into that separate space takes a specific process, and the book calls it **ETL**, **extract**, **transform**, **load**. Data gets pulled out of each OLTP database, either as a periodic dump or a continuous stream of updates. That raw data then gets reshaped into a clean, analysis-friendly structure, and finally loaded into the warehouse. Picture fifty different systems, each holding its own slice of the business, all getting extracted, cleaned, and funneled into one organized place an analyst can actually make sense of. A data warehouse usually stores everything in a relational model, rows and columns, queried through ordinary SQL.

This is the ETL flow laid out visually, an ecommerce site, a stock-keeping app, and a vehicle route planner, each with their own database, all getting extracted and transformed before landing in one shared warehouse a business analyst can query freely.

![Figure 1–1: A simplified outline of ETL into a data warehouse. Image from Designing Data-Intensive Applications, 2nd Edition, by Martin Kleppmann and Chris Riccomini (O’Reilly Media, 2026).](/images/blog/why-your-bank-app-and-your-companys-sales-report-run-on-completely-different-systems/fig-03.png)
*Figure 1–1: A simplified outline of ETL into a data warehouse. Image from Designing Data-Intensive Applications, 2nd Edition, by Martin Kleppmann and Chris Riccomini (O’Reilly Media, 2026).*

## Where the Warehouse Falls Short

A data warehouse solves the silo problem, but it comes with a real limit. It was built mainly for structured data, information that fits neatly into rows and columns. The moment your data doesn’t look like a spreadsheet, the warehouse starts to strain.

There’s a second limit that has nothing to do with structure. Plenty of the tools a business runs on are SaaS products it doesn’t own the database for, customer relationship management software, email marketing platforms, credit card processors. You can’t extract straight from their database because there isn’t one you can reach, only an API the vendor lets you talk to. Pulling that external data into your own warehouse still matters, it lets you run analysis the vendor’s API was never built to support, and a small category of specialist tools grew up just to handle this job, services like Fivetran, Singer, and Airbyte, built specifically to move data out of SaaS APIs and into your warehouse.

## HTAP: Trying to Do Both at Once

One more piece worth knowing about sits between OLTP and OLAP instead of choosing one side. It’s called HTAP, hybrid transactional and analytical processing, and the goal is to run both transactional work and analytical queries inside a single system, no ETL pipeline required to move data anywhere.

HTAP isn’t trying to replace the data warehouse. It earns its place in a narrower situation, when one application genuinely needs both things from the same data at the same time, fast, low-latency reads and writes on individual records, and heavier analytical scans across a large number of rows. Fraud detection is the example the book gives, and it makes sense the moment you picture it. You need to update and check individual transactions instantly, while also spotting patterns across thousands of them to catch something suspicious before it goes further.

## Data Lakes: Where Nothing Gets Thrown Away

The warehouse works well for the kind of clean, structured questions a business analyst asks through a BI dashboard. It works far less well for a data scientist trying to train a model. That work usually means turning rows and columns into vectors and matrices of numbers, a step called **feature engineering**, and it often needs access to the data in a rawer, messier form than any warehouse schema is willing to give up.

That need is what a data lake is for. A data lake is a centralized repository that holds a copy of pretty much anything that might be useful later, structured or not, still pulled in through ETL from the same operational systems, but without forcing it into any particular format, model, or schema along the way. Where a warehouse is an organized storeroom with everything shelved and labeled, a lake is closer to a forest, nothing sorted, nothing thrown out, but everything still there if you know where to look. The data sits in the same raw form the operational systems produced it in, and each person who needs it, a data scientist, an ML engineer, a researcher, gets to shape that raw material into whatever form actually fits their own work. The book gives this idea a name that stuck with me instantly, the sushi principle. Raw data is better.

## Systems of Record vs Derived Data

One more distinction from today’s reading sits right next to operational versus analytical, and it’s easy to mix up with it, so it’s worth keeping separate in your head. This one is about where data originally comes from, not about how fast you need to read it.

A **system of record**, also called a source of truth, holds the authoritative, original version of a piece of data. When new information enters your company, it enters through a system of record first. A **derived system**, on the other hand, holds data that came from somewhere else, transformed or processed into a different shape. The test for telling them apart is almost mechanical, if you lost the data in a derived system entirely, could you rebuild it from the original source. If yes, it’s derived. A data warehouse and a data lake are both, by definition, derived data, everything inside them was built from something that already existed somewhere else. And one more detail worth holding onto, a database, a storage engine, or a query language is never inherently one or the other. The same piece of technology can serve as a system of record in one part of your architecture and hold derived data in another.

As all of this, warehouses, lakes, ETL pipelines, HTAP systems, grew more serious inside real companies, two jobs appeared to manage the complexity. **Data engineers** are the people who connect operational and analytical systems and take ownership of an organization’s data infrastructure as a whole, the ETL pipelines, the warehouse, the lake, all of it. **Analytics engineers** pick up from there, shaping and modeling that raw data into something business analysts and data scientists can actually work with instead of wading through.

## The Trade-Off, Again

By the end of today’s reading, the thing sitting with me most isn’t OLTP or OLAP by itself. It’s Sowell’s line again. There is no universal right answer here. A simple monolith is easier to build and run, until it can’t keep up. A cache makes reads faster, but now you have to worry about that cached answer going stale. A dedicated analytical system makes deep analysis possible, but now you’re maintaining a second piece of infrastructure and a pipeline to feed it. Every one of these choices buys you something by costing you something else. The job isn’t finding the system with no downsides. It’s understanding your own trade-offs well enough to pick the right ones on purpose.

That’s day one. Next time I want to go further into how databases actually store what you hand them, and why the storage engine underneath a database changes almost everything about how it performs.

If you’ve read this book already, tell me which idea in it rewired something for you. If you haven’t read it yet and this made sense, stick around, day two is coming soon.
