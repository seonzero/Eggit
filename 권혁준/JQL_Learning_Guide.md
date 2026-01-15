# JQL Learning Guide

> **Goal**
> Learn JQL so our team can **find Jira issues fast**, **share filters**, and **use dashboards better**.

> **Scope**
> JQL basics → common patterns → team rules → practice

---

## 0) What is JQL?

* JQL (Jira Query Language) is a search language for Jira issues
* You can use it in:

  * Issue search
  * Filters
  * Boards and backlogs
  * Dashboards

---

## 1) Basic Syntax

### Basic structure

```
<field> <operator> <value>
[AND | OR <field> <operator> <value>]
ORDER BY <field> ASC | DESC
```

### Common operators

* `=` : equals
* `!=` : not equals
* `IN` / `NOT IN` : in a list / not in a list
* `~` / `!~` : contains text / does not contain text
* `IS EMPTY` / `IS NOT EMPTY`
* `>` `>=` `<` `<=`
* `AND` `OR` `NOT`
* `( )` : group conditions

---

## 2) Common Fields You Will Use

* `project`
* `issuetype`
* `status`
* `assignee`
* `reporter`
* `priority`
* `labels`
* `components`
* `fixVersion`
* `created`
* `updated`
* `summary`
* `description`

> Tip: Field names can be different by Jira settings.
> Use **Advanced search** in Jira to check field names.

---

## 3) Dates and Time

### Relative dates

* Updated in the last 7 days

```
updated >= -7d
```

### Current user

* Issues assigned to me

```
assignee = currentUser()
```

---

## 4) Sorting Results

* Latest updated first

```
ORDER BY updated DESC
```

* High priority first, then latest

```
ORDER BY priority DESC, updated DESC
```

---

## 5) Practical Filter Examples

### 5.1 My open issues in the current sprint

```
project = ABC
AND sprint in openSprints()
AND assignee = currentUser()
AND statusCategory != Done
ORDER BY priority DESC, updated DESC
```

### 5.2 Bugs for a release version

```
project = ABC
AND issuetype = Bug
AND fixVersion = "1.4.0"
ORDER BY updated DESC
```

### 5.3 Issues with a specific label

```
project = ABC
AND labels = needs-root-cause
AND statusCategory != Done
ORDER BY updated DESC
```

### 5.4 Issues updated in the last 3 days

```
project = ABC
AND updated >= -3d
ORDER BY updated DESC
```

### 5.5 Search by keyword

```
project = ABC
AND (summary ~ "timeout" OR description ~ "timeout")
ORDER BY updated DESC
```

---

## 6) Team Rules for Writing JQL

To make filters easy to read and share:

1. **Always start with project**

   ```
   project = ABC AND ...
   ```

2. **Use parentheses for clear meaning**

   ```
   AND (status = "In Progress" OR status = "Review")
   ```

3. **Put ORDER BY at the end**

4. **Filter name rule (recommended)**

   * `[Team/Area] Purpose`
   * Example: `[BE] Sprint - My Open Issues`

---

## 7) When Search Results Look Wrong

Check these first:

* Is the value correct? (status, issuetype, fixVersion, spelling)
* Do `AND` / `OR` need parentheses?
* Do you have permission to see the issue?
* Is the field name correct (custom fields)?

---

## 8) Practice (Try Yourself)

1. Bugs in project ABC updated in the last 14 days
2. Issues with **High priority or higher** and **not done**
3. Issues with `cache` in summary and **no assignee**
4. Issues with **empty fixVersion**
5. Issues with component `api`, ordered by latest update

---

## 9) JQL Cheat Sheet

### Assignee / Status

```
assignee = currentUser()
assignee IS EMPTY
statusCategory != Done
```

### Lists

```
issuetype IN (Bug, Task)
labels IN (backend, urgent)
```

### Text search

```
summary ~ "keyword"
description !~ "deprecated"
```

### Dates

```
created >= -7d
updated >= startOfDay(-30d)
```

### Sorting

```
ORDER BY updated DESC
ORDER BY priority DESC, updated DESC
```