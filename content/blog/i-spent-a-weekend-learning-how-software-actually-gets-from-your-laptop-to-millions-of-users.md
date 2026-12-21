---
title: "I Spent a Weekend Learning How Software Actually Gets from Your Laptop to Millions of Users"
date: "2026-04-19"
description: "Unpacking CI/CD pipelines, containerization, reverse proxies, CDNs, and orchestration from a developer perspective stepping into infrastructure."
tags: ["DevOps","AWS","Infrastructure","CI/CD"]
sections: ["devops"]
---

A deep dive into DevOps, AWS, Docker, and everything in between

You know that feeling when your app works perfectly on your machine, and then the moment it hits a real server, something breaks? I spent years assuming that was just how things were. The more I dug into how modern infrastructure actually works, the more I realized: the gap between writing code and shipping software is not a mystery. It is a craft, and it has a name. It is called DevOps.

I want to walk you through everything I learned, from the culture behind DevOps all the way to the DNS routing policies that decide which server your request lands on. I am going to explain it the way I wish someone had explained it to me, starting from scratch.

## DevOps is a mindset before it is a toolset

Most people hear DevOps and immediately think of Jenkins or GitHub Actions or some pipeline running in the cloud. Those are tools. The actual idea behind DevOps is simpler and more human than that.

Traditionally, the team writing code and the team running servers were completely separate. Developers would finish their work and hand it over to operations, who had to somehow make it run in production. When something broke, nobody agreed on whose fault it was. Deployments were scary, rare, and stressful.

DevOps is the decision to stop doing that. It brings those two groups together under a shared culture built on four things: responsibility that everyone owns, continuous learning, automation of every repetitive task, and measurements that tell you whether things are actually getting better. A blame-free environment matters more than it sounds. When people are afraid to be blamed for mistakes, they stop taking the risks that lead to improvement. When mistakes become information instead of accusations, the whole team gets smarter.

The automation part is where it gets satisfying. The goal is that you push your code to GitHub and everything else, running the tests, building the app, deploying it to a server, just happens on its own. You write the code. The machine does the rest.

## Before your app loads, something remarkable happens

I want to talk about DNS before we get to containers and cloud servers, because DNS is the thing almost no one explains well and it is genuinely fascinating once you understand it.

When you type google.com into a browser, your computer has no idea where that is. There is no built-in map of domain names to IP addresses. Instead, your computer starts asking questions. It asks your ISP’s resolver, which asks the root DNS servers, which point to the right top-level domain server for .com, which then points to the authoritative nameserver that actually has the record for google.com. This whole chain happens in milliseconds, every single time, for every website on the internet. It is a distributed lookup system running invisibly beneath every web request you have ever made.

AWS manages all of this through a service called Route 53, and Route 53 does something interesting. It does not just translate names to IP addresses. It can make decisions about which server to send you to based on where you are, how fast the servers are responding, and how much traffic each one has already received.

*Route 53 does not just translate names to IP addresses. It makes intelligent decisions about which server in the world is best suited to handle your specific request right now.*

### Route53 Routing Policies:

The simplest version is called **simple routing**. You have one server. Someone types your domain. Route 53 gives them the IP. Done.

But things get more interesting from there. With **latency-based routing,** Route 53 knows the response time from various AWS regions around the world. If you have servers in New York and London and someone in Paris makes a request, Route 53 does not just pick randomly. It sends that user to London, because the latency is lower. Users get faster responses without doing anything differently.

**Weighted routing** is the one I find most clever from an engineering standpoint. You are about to release a new version of your app, but you are not completely sure it works. You can tell Route 53 to send five percent of traffic to the new version and ninety-five percent to the old one. If the new version starts throwing errors, only five percent of your users are affected. If it looks fine after a few hours, you bump it up. This is called a **canary deployment**, and weighted routing is how AWS makes it easy.

**Geolocation routing** is what Netflix uses. Some content is legally licensed for certain regions and not others. When a user in Germany makes a request, Route 53 can read their IP address to determine their location and route them to servers that serve content appropriate for that region. The routing policy essentially becomes a way to enforce geographic rules at the infrastructure level.

**Failover routing** is the one you hope you never need but are very glad exists. You designate a primary server and a backup. Route 53 continuously checks whether the primary is healthy. The moment it goes down, all traffic automatically switches to the backup. Your users might not even notice the outage.

## The container revolution, and why it actually matters

Before containers, the standard way to run an application was on a virtual machine. A **virtual machine** is a piece of software that pretends to be an entire computer. It has its own operating system, its own memory, its own everything. You could run several of them on one physical server, but each one was heavy. Booting one took minutes. They consumed a lot of RAM just to exist.

**Containers** solve this differently. Instead of pretending to be a separate computer, a container shares the operating system of the host machine but keeps its own application and dependencies isolated. The result is something that starts in seconds, uses far less memory, and can be moved between machines trivially.

**Docker** is the tool that made containers accessible to regular developers. The way it works is almost elegant in its simplicity. You write a **Dockerfile**, which is just a text file describing what your application needs. Which base operating system, which packages to install, which files to copy in, which command to run when it starts. Docker reads that file and builds an **image**, which is essentially a frozen, portable snapshot of your application and its entire environment. Then you run that image, and what you get is a **container:** your application, running in isolation, behaving exactly the same whether it is on your laptop or a server in Tokyo.

The phrase **“it works on my machine”** almost entirely disappears when you use Docker, because the machine your code runs on is the container itself, and the container travels with the code.

Once you start building anything real, you end up with multiple containers: one for your backend, one for your database, maybe one for a caching layer. **Docker Compose** lets you describe all of them in a single file and start everything with one command. Instead of opening three terminal windows and running three separate start commands in the right order, you run docker compose up and the whole stack comes alive.

## Where the containers actually live

A Docker image sitting on your laptop is not very useful to anyone else. At some point it has to go somewhere. AWS has a service called ECR, **Elastic Container Registry**, which is essentially a private storage vault for your Docker images. You build the image locally, push it to ECR, and now any server in your AWS infrastructure can pull it down and run it.

Once your image is in ECR, you have to decide where it runs. The obvious choice is EC2, which is just a virtual server in the cloud. You SSH into it, pull the image, run the container, and your app is live. That works fine, but you pay for the EC2 instance whether your app is getting a thousand requests per minute or zero. It sits there running, costing money, even at three in the morning when nobody is using it.

ECS, the **Elastic Container Service**, offers a different model. When you pair it with AWS Fargate, the infrastructure becomes **serverless**, meaning AWS only spins up the actual compute power when your container needs it. You pay for what you use, not for a server that is standing by waiting. For applications with unpredictable or bursty traffic, the cost difference can be significant.

**Simple Storage Service (S3)** handles a different kind of storage. If EC2 and ECS are where your code runs, S3 is where your files live. User profile pictures, video uploads, PDF exports, database backups. It is infinitely scalable object storage. You never have to worry about running out of space. AWS also has **S3 Glacier** for things you need to keep around but rarely access, like old archive footage on a YouTube channel. Glacier is much cheaper because AWS accepts that retrieval will take longer.

## Making deployments boring, which is exactly what you want

If you have to manually SSH into a server and run commands every time you want to deploy, deployments will always be a little stressful. You will avoid doing them. You will batch changes together. And when something goes wrong, it will be hard to know which change caused it.

CI/CD solves this by making deployment automatic and repeatable. CI stands for **continuous integration**, which means every time someone merges code, it gets automatically tested. CD stands for **continuous delivery** **or deployment**, which means that if the tests pass, the code automatically gets built and shipped.

**GitHub Actions** is where a lot of teams do this now. It lives right inside your GitHub repository. You write a YAML file that says: when code gets merged to the main branch, run the tests, build a Docker image, push it to ECR, and tell ECS to deploy the new version. The whole pipeline runs without anyone touching a server. A developer merges a pull request, goes to make coffee, and comes back to find the feature is live.

The boring deployment is the good deployment. When deploying is a button press instead of a ritual, you deploy more often, in smaller increments, and problems become easier to trace and fix.

## A few things that tie the picture together

IAM, **Identity and Access Management**, is AWS’s answer to the question of who gets to do what. The root account is the master account you create when you first sign up for AWS. You should almost never use it directly. Instead, you create IAM **users** for people, **groups** to manage permissions at scale, and roles for services that need to temporarily access other services. All of those permissions are defined in JSON documents called **policies**. The principle is always to give the minimum access needed. A Lambda function that reads from one S3 bucket does not need access to your entire account.

**Nginx**, pronounced engine-x, is a web server that most developers encounter as a **load balancer** or **reverse proxy**. When your application grows to the point where a single server cannot handle the traffic alone, Nginx sits in front of multiple servers and distributes incoming requests between them, sending each new request to whichever server is currently least busy. As a reverse proxy, it listens on port 80, the standard web port, and forwards requests to your application running on a different internal port. Users never see your application server directly. They see Nginx.

**Relational Database Service(RDS)** is AWS’s managed database service. Running a database yourself means installing the software, configuring backups, applying security patches, handling failover when a disk dies. RDS does all of that for you. You choose your database engine, MySQL or PostgreSQL or others, and AWS handles the infrastructure. Your job is just to use the database, not maintain it.

The **API Gateway** deserves a mention because it solves a problem that becomes obvious once you have more than one backend service. Instead of every client knowing the address of every service, they all talk to the API Gateway. The Gateway handles routing, authentication, rate limiting, and logging in one place. Your services stay simple and focused. The Gateway handles the traffic.

---

The thing I kept noticing as I learned all of this is how each piece exists because of a specific, real problem someone ran into. Virtual machines were too heavy, so containers appeared. Manual deployments were error-prone, so CI/CD pipelines appeared. A single server had limits, so load balancers appeared. None of this is abstract engineering for its own sake. It is a long series of practical solutions to practical problems, built up over decades by people who got tired of things breaking.

Once you see it that way, the whole stack becomes a lot less intimidating. You are not learning a pile of disconnected tools. You are learning the story of how software got from fragile to resilient, one problem at a time.
