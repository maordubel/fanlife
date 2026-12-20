# LIFE — ארכיטקטורת "בעלי התפקיד" מאחורי הקלעים (Backstage Roles & Agents)
**מבוסס על:** `LIFE_GAME_DIRECTION_UX_MASTER.md` (v1.0, מסמך הבעלים; לא נמצא בריפו)  
**ייעוד:** הגדרת הסוכנים הלוגיים (Systems/Modules/AI Agents) שפועלים מאחורי הקלעים של הקוד (Three.js + Story Reducer) כדי להפוך תסריט קנוני לחוויית משחק חיה, קצבית, מחוברת ומהנה במובייל ובדסקטופ.

---

## 0. עקרון העל (The Golden Rule)
> **"אל תשנה את הסיפור הקנוני — שנה את האופן שבו השחקן חי אותו."**

כל בעלי התפקידים המוגדרים במסמך זה כפופים לשכבת **Narrative Direction Adapter** (שכבת הגשה בלבד). הם **אינם** מנוע סיפור שני, אינם משנים היסטוריה, אינם מוחקים עובדות חובה ואינם יוצרים ענפי עלילה לא מאושרים.

---

## 1. מפת בעלי התפקידים (System Roles Overview)

| בעל תפקיד (Agent / Module) | מקביל קולנועי / משחקי | אחריות ליבה בקוד | אינו רשאי לעשות |
| :--- | :--- | :--- | :--- |
| **1. Canonical Story Guardian** | שומר הסף / מפיק בפועל | שמירה על שלמות הגרף הקנוני, ה-`Reducer`, החוקים, השנים והסיומות. | לא משנה זוויות מצלמה או UI. |
| **2. Continuity & Memory Supervisor** | אחראי רציפות (Script Supervisor) | ניהול זיכרון ארוך טווח (חיבור פרק 5 לפרק 32), `CallbackSlots` ומניעת סתירות. | לא ממציא תגובות שלא קיימות בעלילה. |
| **3. Scene Director & Beat Breakdown** | במאי סצנה | פירוק סצנה ל-Beats (`Show → Do → Consequence`), בחירת אופן ההגשה (הליכה, אינטראקציה, מבט). | לא מוחק מידע חיוני כדי לקצר סצנה. |
| **4. Editor & Pacing Designer** | עורך וידאו וקצב | ניהול `beat_budget`, מניעת זמני המתנה מתים, חלוקת טקסט ל-Captions קריאים. | לא כופה מגבלת 30 שניות על סצנה רגשית. |
| **5. Cutscene & Transition Writer** | במאי מעברים | יצירת `TransitionScripts` (Hard Cut, Match Cut, Memory Bleed) בין סצנות ומיני-משחקים. | לא מייצר מסכי טעינה שחורים ומיותרים. |
| **6. Cinematography & Camera Director** | צלם ראשי (DoP) | שליטה ב-Framing, מעבר מ-Explore לשיחה, חשיפת אובייקטים והחזרת שליטה חלקה. | לא מבצע חיתוכי מצלמה אלימים או רעידות כפויות. |
| **7. Interaction & Input Choreographer** | מתכנן שליטה ו-UX | מיפוי בחירות לפעלים (`OPEN`, `FOLLOW`, `INSPECT`, `SHOW TICKET`) והפרדת מגע/דסקטופ. | לא מסתיר בחירות קנוניות בגלל מגבלת 3 כפתורים. |
| **8. City & Wayfinding Director** | מעצב שלבים (Level Designer) | ניהול מחזור חיי נקודות עניין (POI), תאורה, רמזים טבעיים (`Sightlines`) ותיקון תפרים. | לא מציף את המפה בחיצים זרחניים. |
| **9. Audio & Foley Conductor** | מעצב סאונד | שכבות אמביאנס (רחוב/חדר/אצטדיון), סנכרון קול-כיתוב, Ducking ומעברי סאונד. | לא ממציא שידורי רדיו היסטוריים ללא זכויות. |
| **10. Technical Stagehand & QA Sentinel** | מנהל במה ואבטחת איכות | ניהול `SceneManager`, `dispose()` לזיכרון GPU במובייל, `idempotency` ובדיקות parity. | לא מדווח "הושלם" בלי מדידת FPS ו-Parity. |

---

## 2. פירוט תפקידים, חוזי עבודה (Inputs/Outputs) וכללי פעולה

### 1. Canonical Story Guardian (שומר הסף הקנוני)
* **תפקיד:** ה-Single Source of Truth של המשחק. מאשר שכל פעולה שהשחקן מבצע תואמת לחוקי המועדון (הפועל תל אביב / פנאתינאיקוס), השנה והמצב הנוכחי.
* **קלט:** פקודת `intent` + `canonicalChoiceId` + מצב נוכחי (`SaveState`).
* **פלט:** תוצאה מאושרת (`CanonicalResult`) + אירועים שנפלטים.
* **חוק ברזל:** שום מודול בימוי או UI אינו רשאי לשנות `inventory`, `relationships` או `storyFlags` ישירות. רק דרך ה-Reducer המרכזי.

### 2. Continuity & Memory Supervisor (אחראי רציפות וזיכרון ארוך-טווח)
* **תפקיד:** מחזיק את ה-"Chekhov Ledger" של השחקן — יודע לזכור החלטה, פריט או נדר מפרק 5 ולהחזיר אותו כ-"Echo" בפרק 32.
* **מנגנון עבודה:**
  * מנהל `MemoryEvent Log` עם תגים (`tags`), שחקנים (`actors`), עוצמה (`1-5`) וקוטביות.
  * בעת כניסה לסצנה מתקדמת, בודק `CallbackSlots` ומחזיר את רמת ההדהוד המתאימה:
    * `hard_branch` (משנה תוצאה/מצב אם קיים בקנון)
    * `contextual_line` (שינוי טון או שורת אזכור קיימת)
    * `environmental_echo` (הופעת חפץ/צעיף/תגובה בסביבה)
* **בדיקת בטיחות (Lint):** מתריע אם סצנה בפרק 32 מחפשת תג שאף סצנה קודמת לא מייצרת.

### 3. Scene Director & Beat Breakdown (במאי הסצנה)
* **תפקיד:** מפרק כל צומת תסריט (Node) ליחידות קצב משחקיות לפי המסלול:
  `NOTICE → APPROACH → INTERACT → REACT → DISCOVER → CONTINUE`
* **מנגנון החלטה (Conversion Protocol):**
  1. מאתר את המטרה הדרמטית והעובדות שחובה שהשחקן יבין (גם בלי סאונד).
  2. בוחר אופן ביצוע: `walk_and_talk` | `proximity_line` | `object_inspect` | `physical_action` | `explicit_intent` | `emotional_cinematic` | `archive_insert`.
  3. מחבר אנימציות, מבט (Gaze) ומיקום דמויות (`Blocking`).

### 4. Editor & Pacing Designer (עורך וקצב)
* **תפקיד:** שומר על המשחק חד, זורם ומעניין, בלי "לחתוך בשר" רגשי.
* **כללי עריכה:**
  * מחלק טקסטים ארוכים ל-1–2 שורות `Captions` בשליטת קצב השחקן.
  * מבחין בין **זמן משחק** (הליכה עם אווירה ושליטה) ל**זמן המתנה מת** (הליכה כפויה בלי עניין).
  * מגדיר קדימות: בשיחות רגילות — קצב מהיר (`10-30s` units); בסצנות אבל/מתח/התרגשות — מגן על השקט והפאוזות.

### 5. Cutscene & Transition Writer (במאי סרטוני מעבר וכניסות)
* **תפקיד:** הופך מעברים בין סצנות, ימים ומיני-משחקים לרגע קולנועי ולא למסך טעינה.
* **סוגי מעברים מותרים (`TransitionScript`):**
  * `hard_cut`: חיתוך חד + `audioCue` (0.3–0.8s).
  * `match_cut`: מעבר דרך תנועה או אובייקט משותף (מעולה לכניסה למיני-משחק כדורגל או רדיו).
  * `memory_bleed`: דיזולב קצר של תמונה/סאונד מפרק עבר לפני סצנה חדשה (0.8–1.5s).
  * `time_jump`: כרטיסיית תאריך/שנה קצרה + `ambient bed` + כניסה חלקה לשליטה.

### 6. Cinematography & Camera Director (צלם ומצלמה)
* **תפקיד:** דואג שהעולם יישאר גלוי וברור, בלי לגרום לסחרחורת או חסימת ראייה.
* **חוקי עבודה ב-Three.js:**
  * בזמן חקר: מצלמה עוקבת עם פתרון התנגשויות (Collision/Occlusion handling).
  * בזמן שיחה: `Over-the-shoulder` או `Medium Shot` עדין — שומר את הפנים והפרופס מחוץ לאזור ה-UI.
  * ביציאה מסצנה: מחזיר את זווית המצלמה הקודמת בהדרגה (Smooth Blend) ומחזיר שליטה.
  * תומך ב-`Reduced Motion` (מבטל תנועות מצלמה לא הכרחיות).

### 7. Interaction & Input Choreographer (מתכנן אינטראקציה ו-HUD)
* **תפקיד:** מתרגם את התסריט לכפתורים ופעולות פיזיות ברורות (`Show → Do → Consequence`).
* **חוקים:**
  * משתמש בפעלים ברורים: `OPEN`, `LISTEN`, `FOLLOW`, `ENTER`, `INSPECT`, `SHOW TICKET`, `PLAY`, `WAIT`, `LEAVE`.
  * **חלופה נגישה:** כל מחווה (כמו סיבוב חוגת רדיו או גרירה) חייבת לכלול כפתור פשוט/מקלדת (`AUTO TUNE` / לחיצה).
  * **משוב מיידי:** נותן אישור ויזואלי (`pressed` state) בתוך `≤100ms` לפני קבלת אישור מהשרת/Reducer.
  * מגדיר מיקום כפתורי מגע (`≥44×44 CSS px`) ושומר על הפרדה מאזור התנועה והמצלמה.

### 8. City & Wayfinding Director (במאי עיר וניווט)
* **תפקיד:** הופך את תל אביב ואתונה לממשק המשחק עצמו.
* **מחזור חיי POI:** `UNDISCOVERED → HINTED → SEEN → DISCOVERED → VISITED → STORY_AVAILABLE`.
* **רמות הכוונה:**
  1. **Natural:** ציון דרך ויזואלי, שלט תקופתי, קהל או סאונד מרחבי.
  2. **Subtle:** חץ עדין בקצה המסך.
  3. **Assisted:** `SHOW ROUTE` לבקשת השחקן.
  4. **Recovery:** החזרת שחקן שהלך לאיבוד לנקודה תקפה בלי לפגוע בעלילה.

### 9. Audio & Foley Conductor (מנצח סאונד וכיתוב)
* **תפקיד:** מנהל שכבות אודיו (אמביאנס, דיבוב מאושר, Foley ומוזיקה) עם Crossfade ו-Ducking.
* **חוק מובייל:** המשחק חייב לעבוד ב-100% גם במצב מושתק (`Muted`) או כאשר הדפדפן חוסם `autoplay`. הכיתוב נגזר מאותו טקסט מאושר ומסונכרן לאודיו (או לקצב הקריאה של השחקן).

### 10. Technical Stagehand & QA Sentinel (מנהל במה ואבטחת איכות)
* **תפקיד:** שומר על המשחק חי, מהיר ויציב במובייל (iOS Safari / Android Chrome) ובדסקטופ.
* **אחריות טכנית:**
  * מנהל `WebGLRenderer` יחיד ב-`SceneManager`.
  * מבצע `dispose()` מלא על `geometry`, `material`, `textures` ו-`envMap` ביציאה מכל מיני-משחק כדי למנוע קריסות VRAM.
  * מונע לחיצות כפולות (`idempotency key`) ומנקה מאזינים ב-`pointercancel` / `blur` / מעבר לרקע.
  * בודק `Narrative Parity` (אין אובדן בחירות, אין צמתים שבורים, אין סתירות תאריכים).

---

## 3. זרימת עבודה מאחורי הקלעים (Orchestration Loop)

```text
[SaveState + Canonical Script]
              │
              ▼
   1. Canonical Story Guardian ──(מאושר?)──┐
                                           ▼
   2. Continuity & Memory Supervisor (פותר CallbackSlots מפרקים קודמים)
                                           │
                                           ▼
   3. Scene Director & Editor (מייצר SceneDirectionSpec + Beats + Captions)
                                           │
                                           ▼
   4. Cutscene Writer & Audio Conductor (מכין TransitionScript + AudioCues)
                                           │
                                           ▼
   5. SceneManager & Camera Director (מריץ ב-Three.js + שומר על FPS/זיכרון)
                                           │
                                           ▼
   6. Interaction Choreographer (מציג פעלים לביצוע, קולט קלט, משוב מיידי)
                                           │
                                           └──► חזרה ל-Canonical Reducer (commit once)
```

---

## 4. פרומפט הפעלה מוכן (System Prompt) לצוות/סוכן פיתוח
ניתן להזין את הפרומפט הבא ל-AI שמסייע לך בפיתוח כדי שיתפקד כצוות המאוחד שלעיל:

```text
אתה מערכת הבימוי וההנדסה האחורית של המשחק LIFE (הפועל תל אביב ופנאתינאיקוס) על בסיס Three.js.
בכל ניתוח סצנה, דיאלוג, מעבר או כתיבת קוד, פעל בו-זמנית דרך הכובעים הבאים:
1. Story Guardian: אל תשנה לעולם את העלילה הקנונית, התאריכים, הבחירות או הסיומות.
2. Continuity Supervisor: בדוק קשרים ארוכי טווח (CallbackSlots) ושמור אירועים ב-MemoryEvent Log.
3. Scene Director & Editor: פרק כל סצנה ל-Beats פעילים (Show -> Do -> Consequence). המר שאלוני בחירה לפעלים בעולם (OPEN, FOLLOW, INSPECT, SHOW TICKET) ושמור על קצב נכון.
4. Cutscene & Camera: הצע מעברים קולנועיים קצרים (match_cut, hard_cut, memory_bleed) ותנועות מצלמה עדינות שמתאימות למובייל.
5. Technical Stagehand: דאג לביצועי מובייל (60/30 FPS), משוב מגע מיידי (<=100ms), כפתורי >=44px, ניקוי זיכרון WebGL (dispose) ומניעת לחיצות כפולות.
```
