# Bookwise Companion

this is my already working prototype with this add these features to my app along with the above sepecified thing




Modify Existing App: AI Book Learning + Topic-Based Explanation + Evaluation

I already have an existing book-learning web app with a basic UI and functionality. Do not rebuild the application from scratch. Keep the existing visual language, layout, typography, spacing, colors, rounded cards, and overall design style, but significantly extend the functionality according to the requirements below.

The current page was originally designed around uploading a sales book. I now want to make it a general-purpose AI book learning and evaluation application that works with any educational or knowledge-based book.

1. Change the Main Hero Section

Change the current heading from:

"Upload a sales book. Find out what you actually understood."

to:

"Upload a book. Find out what you actually understood."

Keep the highlighted/emphasized text style from the current design.

Change the supporting text to something similar to:

"AI reads your book, helps you understand specific topics, answers your doubts, and evaluates how well you can apply what you learned."

The application should no longer be restricted to sales books.

It should support books from areas such as:

Business

Marketing

Programming

Computer Science

Mathematics

Science

Finance

Psychology

Self-development

Engineering

Education

Any other text-based subject

2. Book Upload System

Keep the existing book upload component, but make it generic.

Supported formats:

PDF

PowerPoint / PPT / PPTX

TXT

Markdown / MD

The system should extract the text from the uploaded document.

The uploaded book should be processed into a searchable knowledge base.

The application should identify:

Book title

Chapters

Sections

Subsections

Topics

Relevant page/slide numbers where possible

The system must preserve the relationship between extracted content and its original location.

For example:

Chapter 1
→ Topic A
→ Topic B

Chapter 2
→ Topic C
→ Topic D

This structure will be used later for topic-specific RAG.

3. Automatically Detect the Book Index / Table of Contents

This is a very important feature.

After the user uploads the book, the AI must inspect the beginning of the document and identify the Index / Table of Contents / Chapter list if one exists.

The AI should extract the available topics from the index.

For example:

BOOK:

"Zero to One"

INDEX:

The Challenge

Party Like It's 1999

All Happy Companies Are Different

Competition Isn't Capitalism

Last Mover Advantage

The application should convert this into selectable topics.

Do not simply display the raw index text.

Create a structured topic hierarchy.

Example:

Chapter 1
The Challenge

Chapter 2
Party Like It's 1999

Chapter 3
All Happy Companies Are Different

etc.

If the book contains subsections, preserve them.

Example:

Chapter 1
├── 1.1 Introduction
├── 1.2 Core Concept
└── 1.3 Real-world Applications

4. Topic Selection UI

After the book is processed, show a new section called:

"Choose what you want to learn"

Display all detected chapters/topics from the book's index as separate selectable sections/cards.

The user should be able to select:

One topic

Multiple topics

An entire chapter

Multiple chapters

Make the topic selector visually clean and consistent with the existing UI.

Use expandable/collapsible sections if the book contains many chapters.

Example:

CHAPTER 1
[ ] Introduction
[ ] Core Concept
[ ] Applications

CHAPTER 2
[ ] Market Analysis
[ ] Customer Discovery
[ ] Validation

Allow the user to easily see which topics are selected.

Add a clear button such as:

"Continue with selected topics"

5. If the Book Has No Index

The application must handle books that do not contain a proper index/table of contents.

If no usable index is detected, show:

"No index detected"

Then explain:

"We couldn't find a structured index in this book. You can choose the topics you want to study manually."

Provide a text input / textarea:

"Enter the topics you want to study"

Placeholder:

"Example: customer acquisition, product-market fit, pricing strategy"

The user can enter one or multiple topics.

The AI must then locate those topics inside the uploaded document.

For example, if the user enters:

"product-market fit"

the system searches the uploaded book and identifies the relevant sections/pages containing that concept.

The manually entered topic should then behave exactly like an automatically detected topic.

6. Topic-Specific AI Explanation / Doubt Solving

After the user selects a topic, display a large text area.

Section heading:

"Ask anything about this topic"

Textarea placeholder:

"Type your doubt, question, or something you didn't understand..."

Example:

Topic selected:

"Product-Market Fit"

User asks:

"Why is product-market fit important before scaling a startup?"

The AI must answer using the uploaded book as the primary knowledge source.

IMPORTANT:

The AI must use RAG (Retrieval-Augmented Generation).

The retrieval system must be topic-aware.

Do NOT simply send the entire book to the LLM for every question.

Instead:

User selects topic
→ Identify the corresponding book sections/chunks
→ Retrieve relevant chunks from that topic
→ Send retrieved context to the AI
→ Generate the explanation

The RAG system should prioritize content from the selected topic.

For example:

Selected topic:
"Product-Market Fit"

The retrieval query should be scoped toward:

Product-Market Fit

Its chapter

Its subsections

Relevant book chunks

Nearby supporting concepts where necessary

The AI should answer based primarily on the book content.

7. Explanation Quality

The AI explanation should be clear and educational rather than simply copying the book.

For each doubt, the AI should ideally provide:

Simple explanation

Explanation based on the book

Important concepts

Example

Real-world application when appropriate

Connection to related concepts

Short takeaway

Do not unnecessarily make every answer extremely long.

The AI should adapt the explanation to the complexity of the user's question.

If the user asks something that is not covered by the book, clearly distinguish:

"Not directly covered in the uploaded book"

and then optionally provide additional explanation without pretending that it came from the book.

8. Multiple Topic Learning

If the user selects multiple topics, allow the user to switch between them easily.

Example UI:

Selected Topics:

[Product-Market Fit] [Customer Discovery] [Pricing]

When the user selects "Product-Market Fit", the question area should use Product-Market Fit as the active RAG scope.

When the user switches to "Pricing", the RAG scope should change to Pricing.

This ensures that explanations remain relevant to the selected topic.

9. Evaluation Mode

Create a separate major section after the learning/topic explanation section called:

"Test your understanding"

The user should be able to create a custom assessment from the uploaded book.

The user must be able to choose the topics that should appear in the assessment.

Example:

Select topics for evaluation:

[✓] Product-Market Fit
[✓] Customer Discovery
[ ] Pricing
[✓] Market Validation

Only selected topics should be used to generate the assessment.

10. Assessment Configuration

Allow the user to configure:

Number of Questions

Examples:

5
10
15
20
25

Difficulty

Provide exactly three difficulty levels:

Easy

Definition:

"One concept/formula, direct calculation, familiar pattern"

Questions should test basic understanding and direct application.

Medium

Definition:

"2–3 steps, some interpretation, combining concepts"

Questions should require the user to connect multiple ideas or perform moderate reasoning.

Difficult

Definition:

"Multiple concepts, unusual approach, complex reasoning, or significant uncertainty"

Questions should require deeper reasoning, application, interpretation, and combining concepts.

The difficulty must actually influence question generation.

Do not simply change the wording while keeping the same complexity.

11. Assessment Question Types

The assessment should support a mixture of question types.

Include:

Conceptual Questions

Example:

"Explain why product-market fit is important before scaling a company."

Application Questions

Example:

"A startup has strong user growth but very low retention. Based on the concepts in the book, what should the founder investigate first?"

Real-World Scenarios

Example:

"You are a startup founder entering a competitive market. Apply the principles from the selected chapter to decide your strategy."

Aptitude / Calculation Questions

When the selected topic contains formulas, calculations, numerical reasoning, or quantitative concepts, generate appropriate aptitude-style questions.

Analytical Questions

Questions requiring the user to compare, reason, interpret, or make decisions.

The assessment should be able to contain a random mixture of conceptual and real-world questions, while still respecting the selected topics and difficulty.

12. Topic-Aware Question Generation

Every generated question must have an internal relationship to:

Book

Chapter

Topic

Subtopic where available

Difficulty

Question type

Do not generate generic questions unrelated to the uploaded book.

For example:

Selected topic:

"Customer Discovery"

The AI should retrieve the relevant book chunks first and then generate questions from that knowledge.

The question generation pipeline should conceptually be:

Selected Topics
→ Retrieve relevant book chunks
→ Identify concepts
→ Generate questions
→ Validate questions against retrieved content
→ Assign difficulty
→ Present assessment

13. Answer Interface

For questions requiring explanation, provide a large textarea.

Example:

Question:

"A startup has 1,000 users but only 5% return after one month. Using the concepts from the selected chapter, explain what this might indicate and what the founder should investigate."

Textarea:

"Write what you understand..."

The user should be encouraged to explain their reasoning rather than only entering a short answer.

For calculation questions, provide an appropriate answer field.

For multiple-choice questions, provide selectable options.

14. AI Evaluation and Scoring

After the user submits the assessment, evaluate the answers using an AI evaluator.

The scoring must be based on the actual custom test configuration.

Do not use a generic score unrelated to the selected topics or difficulty.

The evaluator should consider:

Correctness

Understanding of the concept

Reasoning

Application

Use of relevant principles from the book

Completeness

Ability to handle the difficulty level

Whether the answer actually addresses the question

For conceptual/open-ended questions, do not require the user's answer to exactly match the wording of the book.

Evaluate semantic understanding.

For example:

Book says:

"Customer retention is an important indicator of product-market fit."

User says:

"If people don't continue using the product, high initial signups may not mean the product is actually solving a lasting problem."

This should receive strong credit because the user demonstrated understanding even though the wording is different.

15. Custom Scoring

The assessment should dynamically generate a scoring rubric based on the user's selected configuration.

For example:

10 questions
5 Easy
3 Medium
2 Difficult

The scoring system should understand that the difficult questions require deeper reasoning than the easy questions.

Every question should have an internal maximum score.

The total should be normalized into a clear final score such as:

82 / 100

Also show:

Correct / strong answers

Partially understood concepts

Weak concepts

Topics that need revision

Explanation of why marks were lost

Recommended topics to revisit

16. Evaluation Results Page

After completing the assessment, show a clear results dashboard.

Example:

Your Understanding

82%

Strong understanding

Then display:

Topic Performance

Product-Market Fit
████████░░ 82%

Customer Discovery
███████░░░ 71%

Market Validation
█████████░ 91%

Difficulty Performance

Easy: 95%

Medium: 82%

Difficult: 64%

This helps the user understand not only their total score but also where they struggle.

17. AI Feedback

After scoring, provide useful feedback.

Sections:

What you understood well

List concepts the user demonstrated correctly.

Concepts to revisit

List topics where the user showed weak understanding.

Why you lost marks

Give concise explanations for incorrect or incomplete answers.

Recommended revision

Suggest specific topics from the uploaded book to review.

Example:

"Revisit Chapter 3 → Customer Validation → Early Customer Feedback."

The recommendations must be based on the actual assessment results.

18. Retest / Practice

After the results, provide buttons:

"Study Weak Topics"

"Retake Assessment"

"Create New Test"

"Ask AI About Weak Topics"

If the user selects "Study Weak Topics", automatically select the weak topics and open the topic-specific AI explanation interface.

This creates the learning loop:

READ
→ SELECT TOPIC
→ ASK DOUBTS
→ LEARN
→ TAKE TEST
→ GET SCORED
→ IDENTIFY WEAK AREAS
→ STUDY AGAIN
→ RETEST

19. Important RAG Architecture Requirement

The application should be designed around a proper book knowledge pipeline.

Conceptually:

UPLOAD BOOK
↓
DOCUMENT PARSER
↓
TEXT EXTRACTION
↓
INDEX / TOC DETECTION
↓
CHAPTER + TOPIC IDENTIFICATION
↓
CHUNK DOCUMENT
↓
STORE METADATA
↓
CREATE EMBEDDINGS
↓
VECTOR DATABASE
↓
TOPIC-AWARE RETRIEVAL
↓
AI EXPLANATION / QUESTION GENERATION / EVALUATION

Each chunk should have metadata such as:

book_id

chapter

topic

subsection

page_number

slide_number where applicable

source_text

This metadata is extremely important because retrieval should be filterable by topic.

20. Different AI Operations Should Use Different Retrieval Scopes

For explanation:

User topic
→ retrieve relevant chunks
→ answer question

For question generation:

Selected topics
→ retrieve relevant chunks
→ generate questions

For evaluation:

Question + expected concept + relevant book context + user answer
→ evaluate answer

For recommendations:

Assessment mistakes
→ identify weak concepts
→ map weak concepts back to book topics
→ recommend relevant sections

Do not use one generic "ask the LLM about the entire book" implementation.

21. UI Flow

The overall application flow should become:

Step 1 — Upload

Upload a book.

Supported:

PDF / PPT / PPTX / TXT / MD

↓

Step 2 — Book Processing

Show:

"Reading your book..."

Then:

"Finding chapters and topics..."

Then:

"Building your book knowledge base..."

↓

Step 3 — Topics

Show:

"Choose what you want to learn"

Display detected index topics.

↓

Step 4 — Learn

Show selected topic.

Large textarea:

"Ask anything about this topic..."

AI provides explanation using topic-specific RAG.

↓

Step 5 — Evaluate

"Test your understanding"

User selects:

Topics

Number of questions

Difficulty

Question mix

↓

Step 6 — Assessment

AI generates the custom test.

↓

Step 7 — Submit

User answers.

↓

Step 8 — AI Evaluation

AI evaluates each answer.

↓

Step 9 — Results

Show:

Overall score

Topic scores

Difficulty scores

Strong areas

Weak areas

Feedback

Recommended revision

↓

Step 10 — Learn Again

User can immediately return to weak topics.

22. Preserve Existing Design

Very important:

Do NOT completely redesign the existing interface.

The current design has:

Warm/off-white background

Rounded cards

Brown/dark primary buttons

Soft borders

Large typography

Clean educational SaaS appearance

Rounded input fields

Minimal visual style

Keep this visual identity.

Extend it rather than replacing it.

The new topic-selection, learning, and evaluation sections should visually belong to the same application.

23. Responsive Design

The new interface must work properly on:

Desktop

Laptop

Tablet

Mobile

On mobile, topic lists should become vertically stacked or horizontally scrollable.

Large text areas should remain comfortable to use.

The assessment interface should not feel cramped on mobile.

24. State Management

Maintain the following state throughout the session:

book
book_id
book_title
file_type
chapters
topics
subtopics
selected_learning_topics
active_topic
user_doubt
chat_history
selected_evaluation_topics
question_count
difficulty
question_types
generated_questions
user_answers
evaluation_results
topic_scores
weak_topics

Do not lose the selected book/topics when navigating between learning and evaluation.

25. Error Handling

Handle these cases gracefully:

Unsupported file

Show:

"This file type isn't supported. Please upload PDF, PPT, PPTX, TXT, or Markdown."

Empty file

Show:

"We couldn't find readable content in this file."

No index

Show:

"No index detected. You can manually specify the topics you want to study."

Topic not found

If the user manually enters a topic that cannot be found:

"We couldn't find this topic in the uploaded book. Try another topic or check the spelling."

AI generation failure

Show a friendly retry option rather than a technical error.

Very large book

Show processing status and avoid freezing the interface.

26. Important Product Principle

The application should NOT feel like a generic chatbot where the user uploads a book and talks to an AI.

It should feel like an AI learning system built around the user's book.

The main experience should be:

BOOK
→ TOPICS
→ UNDERSTAND
→ PRACTICE
→ EVALUATE
→ FEEDBACK
→ IMPROVE

The uploaded book should remain the central source of knowledge.

27. First Version Priority

Implement the features in this order:

General book upload

PDF/PPT/TXT/Markdown text extraction

Index/table-of-contents detection

Automatic chapter/topic extraction

Topic selection UI

Manual topic selection when no index exists

Topic-specific RAG

Topic-specific doubt/explanation interface

Evaluation topic selection

Question count

Easy/Medium/Difficult difficulty system

Conceptual + real-world + aptitude question generation

Open-ended answer textarea

AI answer evaluation

Custom scoring

Topic-wise results

Weak-topic identification

Revision/retest workflow

Build these features into the existing app rather than creating a separate application.

28. Acceptance Criteria

Consider the implementation successful only if this complete example works:

User uploads a PDF book.

App extracts the text.

App detects the book's index.

App displays the chapters/topics as selectable sections.

User selects "Chapter 3 → Product-Market Fit".

User asks:

"Why is product-market fit important?"

AI retrieves relevant chunks specifically related to that topic.

AI provides a clear explanation based on the uploaded book.

User goes to "Test your understanding".

User selects:

Product-Market Fit

Customer Discovery

User selects:

10 questions

Medium difficulty

App generates a mixture of conceptual and real-world questions based on those topics.

User answers using text areas.

AI evaluates each answer.

App generates a score.

App identifies weak topics.

App recommends exactly which topics/sections to revisit.

User can click "Study Weak Topics" and return directly to the AI explanation interface for those topics.

The final application should feel like a complete AI-powered book learning, understanding, and evaluation platform, not just a book uploader or generic AI chatbot.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/895f4db9-e951-44db-afae-b0fa7eb8e8a7).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
