---
title: "Where Should Your Data Live? Normalization, Denormalization, and Joins"
date: "2026-11-14"
description: "Somewhere in your database right now, the same piece of information probably lives in more than one place. A city name copied into ten thousand user profiles. A company logo URL repeated on every résumé that mentions the company."
tags: ["Data Engineering","Software Development","DDIA","Distributed Systems","Software Engineering"]
sections: ["ddia","system-design","backend"]
ddiaChapter: 3
cover: "/images/blog/where-should-your-data-live-normalization-denormalization-and-joins/fig-01.png"
---

Somewhere in your database right now, the same piece of information probably lives in more than one place.

A city name copied into ten thousand user profiles. A company logo URL repeated on every résumé that mentions the company. It works fine today. Then one day the city gets renamed, or the company rebrands, and you find out how many copies there really are.

That is the problem at the center of day seven of Designing Data-Intensive Applications. Every time you save data, you make a quiet decision. You either store it once and point to it, or you copy it into every record that needs it. That decision controls how fast your reads are, how expensive your writes are, and how many ways your data can end up disagreeing with itself.

![](/images/blog/where-should-your-data-live-normalization-denormalization-and-joins/fig-01.png)

Chapter 3 of the Designing Data-Intensive Applications 2nd edition opens this up with a question that looks almost too small to matter. In the book’s résumé example, why is the user’s region stored as region\_id instead of the plain text “Washington, DC, United States”?

Let’s start there.

## One Field, Five Reasons

Picture a profile page with a field for where someone lives. If it is a free text box, saving whatever the user typed makes sense. But the book points out that once you give users a standardized list of regions to pick from, like a dropdown or an autocompleter, you get a lot for free.

Every profile uses the same spelling and style. Ambiguity disappears, because “Washington, DC” on its own does not tell you whether someone means the city or the state. Updates become easy, because the name lives in one place. If a city is renamed for political reasons, you change one row. Localization works, because a standardized list can be translated and shown in the viewer’s own language. And search gets smarter. The list can know that Washington is on the US East Coast, so a search for people on the East Coast can find this profile even though the words “East Coast” appear nowhere in it.

So which is right, the ID or the text? That question has a name. It is normalization.

## What Normalization Actually Means

Normalization is a way of organizing data so that each fact is stored in one appropriate place instead of being repeated across many records. The goal is to avoid the problems that duplication causes, like updating a fact in one place and forgetting the others.

Here is what that looks like with the region example. In a denormalized design, every user row carries the region name itself.

![](/images/blog/where-should-your-data-live-normalization-denormalization-and-joins/fig-02.png)

In a normalized design, the region name lives once in its own table, and each user stores a reference to it.

![](/images/blog/where-should-your-data-live-normalization-denormalization-and-joins/fig-03.png)

The fact “region 10 is called Washington, DC” now exists in exactly one place. That is what makes the second design normalized. It is not the ID by itself. It is the fact that the region’s name belongs to the region, so that is where it is stored.

Why use an ID as the reference? Because the ID is separate from the human readable information, it can stay stable even when that information changes. You can rename the region, translate it, or reclassify it, and none of the user profiles that point to it need to change.

Now think about the denormalized version. Anything humans care about will probably change someday. If that text is copied into thousands of records, every copy needs updating. That means more code, more writes, more disk space, and a real chance that some copies get updated while others do not. When that happens, your database disagrees with itself, and nothing warns you.

So normalization sounds like the obvious winner. It is not that simple, and the reason is joins.

## When Reads Need a Join

If a user profile stores region 10, and the page needs to show “Washington, DC”, the application has to resolve that ID into the region’s name. In a relational database, that is usually done with a join.

```vbnet
SELECT users.*, regions.region_name
FROM users
JOIN regions ON users.region_id = regions.id
WHERE users.id = 251;
```

But not every query needs that join. If the page only needs the user’s name and email, it can read those straight from the users table and never touch regions. Normalization creates relationships that some queries need to resolve. It does not put a join on every read.

A join is also not slow by default. Relational databases are built to run joins efficiently. How much a join costs depends on things like indexes, how much data is involved, how the query is written, and the plan the database picks to run it. A join is something to measure, not something to fear.

**Document databases** are often associated with denormalized data, because their structure makes it natural to keep related information together in one document. Their support for joins varies. Some offer limited join features compared with relational databases, and others have operators for resolving references. When a database side join is not available or not convenient, the application can fetch the related document with a second query instead.

MongoDB is a good example of a document database that can join. It has the $lookup operator, used inside an aggregation pipeline.

```javascript
db.users.aggregate([
  { $match: { _id: 251 } },
  {
    $lookup: {
      from: "regions",
      localField: "region_id",
      foreignField: "_id",
      as: "region"
    }
  }
])
```

The first stage finds user 251. The second stage looks in the regions collection for a document whose \_id matches the user’s region\_id, and puts the result in a field called region. The database resolves the reference so your application does not have to.

## The Logo Problem

The résumé example has a second detail that is easy to read past. The region is a reference to a standardized list, but the organization where someone worked and the school where they studied are stored as plain strings. That part of the profile is denormalized. Thousands of people might have worked at the same company, and nothing in the data connects them.

The book asks whether organizations and schools should become their own entities with their own IDs, and it makes the case with something very ordinary: a logo.

Say you want to show each company’s logo next to its name. In the denormalized version, you copy the logo URL into every person’s profile. Each document is self contained, which feels clean, right up until the company changes its logo. Now you have to hunt down every copy of the old URL across every profile and update it.

In the normalized version, you create one organization entity that holds the name, the logo URL, and anything else you might want later, like a description or a news feed. Every résumé stores only the organization’s ID. Changing the logo means changing one record.

## The Rule of Thumb, and the Crash Nobody Plans For

The book gives a general principle. **Normalized** data is usually faster to write, because there is only one copy to update. It can be slower to read when a query needs joins to put the information back together. **Denormalized** data can make specific reads faster, because the data is already in place. But writes cost more, because there are more copies to update and more disk space in use.

One idea from this section changed how I think about it. You can treat denormalization as a form of derived data. The copies are not the source of truth. They are derived from it, which means you need some process whose job is to keep them in sync.

And that process can fail. Imagine it crashes halfway through updating the copies. Some records now have the new value and some still have the old one. Databases with atomic transactions make this easier to handle, but not every database offers atomicity across multiple documents. Stream processing is another way to keep derived copies consistent.

**So when do you pick which?** Normalized designs are common in OLTP systems, the systems behind everyday transactions like orders and user accounts. They reduce duplication and make it easier to keep updates consistent. Analytical systems often use denormalized structures, such as star schemas, because those make queries across large datasets simpler and aggregations easier to run. These are common patterns, not strict rules. The right structure depends on the workload.

For many applications, a normalized relational model is a sensible place to start. It reduces duplicated data and keeps updates easier to manage. That does not mean every consistency problem goes away. Constraints, transactions, and concurrent updates still matter. And joins are not something that only hurt at huge scale or never hurt at small scale. A small system with a missing index can have slow joins, and a large system with good indexes can run them well. Rather than denormalizing based on a guess about scale, measure the real workload and optimize where it actually hurts.

That is exactly what the next example does, at a scale few of us will ever deal with.

## What X Actually Stores in Your Timeline

If you have been following this series, you will remember the social network case study from Chapter 2. There were two ways to build a home timeline. The normalized way joins posts with follows every time someone opens the app. The denormalized way precomputes each user’s timeline and stores it ready to read.

At X’s scale, running that join on every timeline read was too expensive, so the precomputed timeline works as a cache of the join’s result. The fan-out process pushes each new post into the timelines of everyone who follows its author, keeping that precomputed data up to date.

That work happens asynchronously, so it can be delayed or it can fail partway through. A production system needs ways to handle that, like retrying failed work, making the processing idempotent so a retried update does not insert the same post twice, and some form of recovery or reconciliation to repair timelines that fell behind. This connects straight back to the reliability ideas from day six. Fan-out keeps the copies in sync only as well as it handles its own failures.

You might assume that a precomputed timeline stores the full posts. It does not.

The materialized timelines at X, formerly Twitter, do not store the text of each post. Each entry holds only the post ID, the ID of the user who posted it, and a little extra information to identify reposts and replies. The stored timeline is roughly the precomputed result of this query.

```sql
SELECT posts.id, posts.sender_id FROM posts
JOIN follows ON posts.sender_id = follows.followee_id
WHERE follows.follower_id = current_user
ORDER BY posts.timestamp DESC
LIMIT 1000
```

So when you open your timeline, the service still does two lookups. It looks up each post ID to get the content, plus the number of likes and replies. It looks up each sender ID to get the username, profile picture, and other profile details. Looking up the human readable information behind an ID like this is called **hydrating** the IDs. It is a join, just one done in application code.

**Why not store everything and skip the lookups?** Because the data being referenced changes constantly. A popular post’s like count can change several times every second. People change their usernames and profile photos. The timeline should show the latest values whenever you view it, so copying them into every stored timeline would make no sense. It would also raise the storage cost significantly.

The book uses this to push back on a common belief, that needing joins at read time stops you from building fast, scalable services. **Hydration** can scale well when the service batches its lookups, caches popular posts and profiles, and runs lookups in parallel. The work is mostly set by how many timeline entries are being hydrated, not by rebuilding the whole follow relationship on every read. That does not make the work free. The number of entries, how well the cache performs, and the load on the database all still affect the cost. Hydrating a thousand entries is more work than hydrating twenty. The point is where the work moved, not that it disappeared.

So X denormalizes the expensive part, the relationship between follows and posts, and keeps the fast changing part normalized. The most scalable design is often a mix of both. The questions to ask are how often a piece of information changes and what reading and writing it really costs. Those costs are often driven by outliers, like an account with millions of followers, which creates a very different problem on the write side during fan-out. Normalization and denormalization are not good or bad on their own. They are trade-offs between read performance, write performance, and the effort it takes to build and maintain them.

## When Relationships Stop Fitting in One Document

There is one more thing normalization changes, and it is the shape of the relationships in your data.

The positions and education entries on a résumé are one-to-many, or really one-to-few. One résumé has a handful of positions, and each position belongs to exactly one résumé. These fit naturally inside a single JSON document.

The region\_id field is different. It is many-to-one. Many people live in the same region, and each person lives in one region at a time.

Once organizations and schools become entities with IDs, you get many-to-many relationships. One person can work at several organizations, and one organization has many past and present employees. A relational database usually represents this with an **associative table,** also called a **join table.** Each row in the positions table links one user ID to one organization ID.

Many-to-many relationships do not fit inside one self contained document, so they push you toward a normalized design. In a document model, everything that belongs to one person can still live in one document. That includes their positions with job titles and their education with start and end dates. But the links to organizations and schools work better as references to other documents.

```json
{
  "user_id": 251,
  "first_name": "Barack",
  "last_name": "Obama",
  "positions": [
    {"start": 2009, "end": 2017, "job_title": "President", "org_id": 513},
    {"start": 2005, "end": 2008, "job_title": "US Senator (D-IL)", "org_id": 514}
  ]
}
```

![Figure 3–4. Many-to-many relationships in the document model the data within each dotted box can begrouped into one document](/images/blog/where-should-your-data-live-normalization-denormalization-and-joins/fig-04.png)
*Figure 3–4. Many-to-many relationships in the document model the data within each dotted box can begrouped into one document*

Figure 3–4 in the book makes this easy to see. Two users each sit inside their own dotted box with their own positions and education. In the middle, outside both boxes, sit the shared organizations and schools. Both users point to org 3 and school 1. That shared middle is exactly the part a single document cannot hold.

## Asking the Question Both Ways

Many-to-many relationships usually need to be queried from both sides. You want every organization a particular person has worked for. You also want every person who has worked at a particular organization.

One way to do that is to store references on both sides. The résumé holds the ID of every organization the person worked at, and the organization document holds the IDs of every résumé that mentions it. It works, but look at what just happened. The same relationship now lives in two places, which makes it denormalized, and those two places can drift apart.

The normalized way stores the relationship once and uses secondary indexes to make it fast to query in either direction. The book covers indexes properly in Chapter 4. In the relational schema, the relationship lives once in the positions table. An index on user\_id helps you find all the organizations for one person. An index on org\_id helps you find everyone connected to one organization. The indexes only help the database locate rows quickly. They do not create a second copy of the relationship.

In the document model, the database needs to index the org\_id field of the objects inside the positions array. Many document databases, and relational databases with JSON support, can build indexes on values nested inside a document. So the document model does not lose this ability. It just has to reach inside the document to get it.

## Where the Truth Lives

If there is one idea to take from this section, it is this. Every piece of data needs a home, and every copy you make is a promise you now have to keep.

Normalize, and you reduce duplicated facts, but some queries need joins to put the information back together. Denormalize, and you can make particular reads cheaper, but every extra copy needs a reliable process to keep it up to date.

The X timeline shows that you do not have to pick one side for your whole system. You decide for each piece of data, based on how often it changes and what reading and writing it really costs. And when you are not sure, measure before you duplicate.

That’s day seven. Next I want to get into stars and snowflakes, the schemas analytical systems use, and why they lean so heavily on denormalization.

Now I want to hear from you. Have you ever had to track down stale copies of data that should have lived in one place? Tell me in the comments what broke and how you fixed it. And if you are reading DDIA too, or planning to, follow along so you do not miss day eight.
