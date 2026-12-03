import type { CodeQuestion, CodeUnit } from "./code";

/**
 * Exam questions built on HER course.
 *
 * Every question here comes from the VIVES "Objecten eerst" / BlueJ reader she
 * is actually examined on (Java; H1 Objecten en klassen, H2 Klassendefinities,
 * H3 Primitieve types, H4 Basis). Same running examples as her slides — the
 * TicketMachine, the Circle, the Student with an ArrayList of subjects — and the
 * exam register she meets: "Wat is een accessor?", "Hoeveel velden heeft deze
 * klasse?", "Welke uitspraak over een constructor is juist?".
 *
 * Tagged with the course's own concepts so a miss shows up in the coach view
 * under the right topic. Dutch question, English gloss, Dutch + English answer.
 */
const q = (
  id: string,
  concept: string,
  question: string,
  questionEn: string,
  options: string[],
  answer: string,
  explain: string,
  explainEn: string,
  code = "",
  codeOptions = false,
): CodeQuestion => ({
  id,
  concept,
  lang: code ? "java" : "theorie",
  code,
  question,
  questionEn,
  options,
  answer,
  explain,
  explainEn,
  codeOptions,
});

export const VIVES_QUESTIONS: CodeQuestion[] = [
  // ---------------------------------------------------------- objecten & klassen
  q(
    "vv-klasse-object",
    "oop",
    "Wat is het verschil tussen een klasse en een object?",
    "What is the difference between a class and an object?",
    [
      "Een klasse beschrijft alle objecten van een soort; een object is één concreet exemplaar.",
      "Een object beschrijft alle klassen; een klasse is één exemplaar.",
      "Er is geen verschil, het zijn synoniemen.",
      "Een klasse is een methode, een object is een variabele.",
    ],
    "Een klasse beschrijft alle objecten van een soort; een object is één concreet exemplaar.",
    "Letterlijk uit de cursus: 'een klasse beschrijft alle objecten van een bepaalde soort'. TicketMachine is de klasse; ticketMa1 is één object (één instantie) ervan.",
    "Straight from the course: a class describes all objects of a kind. TicketMachine is the class; ticketMa1 is one object (one instance) of it.",
  ),
  q(
    "vv-toestand",
    "oop",
    "Wat bedoelen we met de 'toestand' van een object?",
    "What do we mean by the 'state' of an object?",
    [
      "De waarden die zijn velden op dat moment bevatten.",
      "De naam van de klasse.",
      "Het aantal methodes dat de klasse heeft.",
      "De plaats van het object op het scherm.",
    ],
    "De waarden die zijn velden op dat moment bevatten.",
    "De toestand is de inhoud van alle velden samen. In de BlueJ-inspector zie je ze staan: price = 500, balance = 0, total = 0.",
    "The state is the contents of all the fields together. In the BlueJ inspector you see them: price = 500, balance = 0, total = 0.",
  ),
  q(
    "vv-velden-tellen",
    "oop",
    "Hoeveel velden (instantievariabelen) heeft deze klasse?",
    "How many fields (instance variables) does this class have?",
    ["drie", "één", "twee", "vier"],
    "drie",
    "De velden zijn de variabelen die rechtstreeks in de klasse staan: price, balance en total. De parameter 'cost' hoort bij de constructor, dat is geen veld.",
    "The fields are the variables declared directly in the class: price, balance and total. The parameter 'cost' belongs to the constructor; that is not a field.",
    `public class TicketMachine {
    private int price;
    private int balance;
    private int total;

    public TicketMachine(int cost) {
        price = cost;
    }
}`,
  ),
  q(
    "vv-veld-vs-param",
    "oop",
    "Wat is 'price' in deze klasse?",
    "What is 'price' in this class?",
    ["een veld (instantievariabele)", "een parameter", "een methode", "een gereserveerd woord"],
    "een veld (instantievariabele)",
    "'price' staat rechtstreeks in de klasse met 'private' ervoor: dat is een veld, ook instantievariabele genoemd. 'cost' daarentegen is een parameter van de constructor.",
    "'price' is declared directly in the class with 'private' in front: that's a field, also called an instance variable. 'cost', by contrast, is a parameter of the constructor.",
    `public class TicketMachine {
    private int price;

    public TicketMachine(int cost) {
        price = cost;
    }
}`,
  ),
  // ---------------------------------------------------------- constructors
  q(
    "vv-constructor-naam",
    "oop",
    "Welke uitspraak over een constructor is juist?",
    "Which statement about a constructor is correct?",
    [
      "Een constructor heeft dezelfde naam als de klasse en geeft nooit een waarde terug.",
      "Een constructor heeft altijd de naam 'main'.",
      "Een constructor geeft altijd een int terug.",
      "Een constructor mag je maar één keer per programma schrijven.",
    ],
    "Een constructor heeft dezelfde naam als de klasse en geeft nooit een waarde terug.",
    "Twee kenmerken uit de cursus: de constructor draagt dezelfde naam als de klasse (TicketMachine) en heeft nooit een retourwaarde — zelfs geen 'void'.",
    "Two features from the course: the constructor has the same name as the class (TicketMachine) and never has a return value — not even 'void'.",
  ),
  q(
    "vv-constructor-rol",
    "oop",
    "Waarvoor dient een constructor?",
    "What is a constructor for?",
    [
      "Om een nieuw object in te stellen (te initialiseren) zodra het gemaakt wordt.",
      "Om het object te verwijderen uit het geheugen.",
      "Om een veld af te drukken op het scherm.",
      "Om de klasse te compileren.",
    ],
    "Om een nieuw object in te stellen (te initialiseren) zodra het gemaakt wordt.",
    "De constructor zorgt dat elk object op de juiste manier wordt ingesteld op het moment dat het aangemaakt wordt. Dat instellen heet initialiseren.",
    "The constructor makes sure each object is set up correctly the moment it is created. That setting-up is called initialising.",
  ),
  q(
    "vv-new",
    "oop",
    "Wat doet deze regel code?",
    "What does this line of code do?",
    [
      "Ze maakt een nieuw TicketMachine-object aan met prijs 500.",
      "Ze roept de accessor getPrice op.",
      "Ze definieert de klasse TicketMachine.",
      "Ze verwijdert een object.",
    ],
    "Ze maakt een nieuw TicketMachine-object aan met prijs 500.",
    "Met het gereserveerde woord 'new' instantieer je een object. De constructor krijgt 500 als argument, dus price wordt 500.",
    "With the reserved word 'new' you instantiate an object. The constructor receives 500 as its argument, so price becomes 500.",
    `TicketMachine automaat = new TicketMachine(500);`,
  ),
  // ---------------------------------------------------------- accessor / mutator
  q(
    "vv-accessor",
    "oop",
    "Wat is een accessormethode?",
    "What is an accessor method?",
    [
      "Een methode die een veld opvraagt en teruggeeft, zonder de toestand te wijzigen.",
      "Een methode die de toestand van het object verandert.",
      "Een methode die het object aanmaakt.",
      "Een methode zonder naam.",
    ],
    "Een methode die een veld opvraagt en teruggeeft, zonder de toestand te wijzigen.",
    "Een accessor (getter) léést enkel: ze geeft een waarde terug en laat de velden ongemoeid. Je herkent ze aan 'get...' en aan een retourwaarde.",
    "An accessor (getter) only reads: it returns a value and leaves the fields untouched. You recognise it by 'get...' and a return value.",
  ),
  q(
    "vv-mutator",
    "oop",
    "Wat is een mutatormethode?",
    "What is a mutator method?",
    [
      "Een methode die de toestand van het object verandert.",
      "Een methode die enkel een waarde opvraagt.",
      "Een methode die dezelfde naam heeft als de klasse.",
      "Een lus die zichzelf herhaalt.",
    ],
    "Een methode die de toestand van het object verandert.",
    "Een mutator (setter) wíjzigt: ze past één of meer velden aan. insertMoney verhoogt balance — dus de toestand verandert. Vaak is ze 'void'.",
    "A mutator (setter) changes: it modifies one or more fields. insertMoney raises balance — so the state changes. It is often 'void'.",
  ),
  q(
    "vv-accessor-herken",
    "oop",
    "Welke van deze methodes is een accessor?",
    "Which of these methods is an accessor?",
    [
      "getBalance",
      "insertMoney",
      "printTicket",
      "TicketMachine",
    ],
    "getBalance",
    "getBalance geeft de waarde van balance terug zonder iets te veranderen: een accessor. insertMoney en printTicket wijzigen de toestand (mutators), en TicketMachine is de constructor.",
    "getBalance returns the value of balance without changing anything: an accessor. insertMoney and printTicket change the state (mutators), and TicketMachine is the constructor.",
  ),
  q(
    "vv-void-vs-return",
    "functions",
    "Deze methode begint met 'void'. Wat betekent dat?",
    "This method starts with 'void'. What does that mean?",
    [
      "Ze geeft geen waarde terug.",
      "Ze geeft een geheel getal terug.",
      "Ze is een constructor.",
      "Ze mag niet aangeroepen worden.",
    ],
    "Ze geeft geen waarde terug.",
    "'void' betekent 'leeg': de methode voert iets uit (hier: balance aanpassen) maar geeft niets terug. Een accessor zou int of String als type hebben in plaats van void.",
    "'void' means 'empty': the method does something (here: changing balance) but returns nothing. An accessor would have int or String as its type instead of void.",
    `public void insertMoney(int bedrag) {
    balance = balance + bedrag;
}`,
  ),
  // ---------------------------------------------------------- toekenning
  q(
    "vv-toekenning-richting",
    "types",
    "Wat doet het toekenningsstatement 'balance = balance + bedrag;'?",
    "What does the assignment 'balance = balance + bedrag;' do?",
    [
      "Rechts wordt berekend en het resultaat wordt in balance bewaard.",
      "Links wordt berekend en bewaard in bedrag.",
      "Het controleert of balance gelijk is aan balance + bedrag.",
      "Het geeft balance terug aan de aanroeper.",
    ],
    "Rechts wordt berekend en het resultaat wordt in balance bewaard.",
    "Een toekenning leest van rechts naar links: eerst wordt 'balance + bedrag' uitgerekend, dan wordt dat in balance gezet. De oude balance wordt dus overschreven. '=' is hier 'wordt', niet 'is gelijk aan'.",
    "An assignment reads right to left: first 'balance + bedrag' is computed, then that is stored in balance. The old balance is overwritten. '=' here means 'becomes', not 'is equal to'.",
  ),
  q(
    "vv-toekenning-vs-vergelijking",
    "types",
    "Wat is het verschil tussen '=' en '==' in Java?",
    "What is the difference between '=' and '==' in Java?",
    [
      "'=' kent een waarde toe; '==' vergelijkt twee waarden.",
      "'=' vergelijkt; '==' kent toe.",
      "Ze doen exact hetzelfde.",
      "'=' is voor getallen, '==' is voor tekst.",
    ],
    "'=' kent een waarde toe; '==' vergelijkt twee waarden.",
    "Eén isgelijkteken (=) is een toekenning: 'x wordt 5'. Twee isgelijktekens (==) is een vergelijking: 'is x gelijk aan 5?'. Een klassieke examenval.",
    "One equals sign (=) is an assignment: 'x becomes 5'. Two equals signs (==) is a comparison: 'is x equal to 5?'. A classic exam trap.",
  ),
  // ---------------------------------------------------------- primitieve types
  q(
    "vv-primitief",
    "types",
    "Welke rij bevat enkel primitieve types?",
    "Which row contains only primitive types?",
    [
      "int, double, char, boolean",
      "int, String, double, boolean",
      "String, Circle, TicketMachine, int",
      "ArrayList, String, char, int",
    ],
    "int, double, char, boolean",
    "De primitieve types uit de cursus zijn int, double, char en boolean. String begint met een hoofdletter en is een objecttype, geen primitief type.",
    "The primitive types from the course are int, double, char and boolean. String starts with a capital letter and is an object type, not a primitive type.",
  ),
  q(
    "vv-double",
    "types",
    "Een veld moet 12,50 euro kunnen bewaren. Welk type kies je?",
    "A field must store 12.50 euro. Which type do you choose?",
    ["double", "int", "char", "boolean"],
    "double",
    "Een int bewaart enkel gehele getallen. Voor een kommagetal (een reëel/decimaal getal) gebruik je double. Let op: in Java schrijf je 12.50 met een punt.",
    "An int only stores whole numbers. For a decimal number you use double. Note: in Java you write 12.50 with a dot.",
  ),
  q(
    "vv-char",
    "chars",
    "Hoe bewaar je het karakter A in een char?",
    "How do you store the character A in a char?",
    [
      "char letter = 'A';",
      "char letter = \"A\";",
      "char letter = A;",
      "char letter = (A);",
    ],
    "char letter = 'A';",
    "Een char staat tussen enkele aanhalingstekens: 'A'. Dubbele aanhalingstekens (\"A\") maken een String, en zonder aanhalingstekens zoekt Java een variabele A.",
    "A char goes between single quotes: 'A'. Double quotes (\"A\") make a String, and without quotes Java looks for a variable called A.",
    `char letter = 'A';`,
  ),
  q(
    "vv-variabele-drie",
    "types",
    "Uit welke drie zaken bestaat een variabele volgens de cursus?",
    "What three things does a variable consist of, per the course?",
    [
      "een naam (identifier), een type en een waarde",
      "een klasse, een object en een methode",
      "een constructor, een accessor en een mutator",
      "een begin, een voorwaarde en een actie",
    ],
    "een naam (identifier), een type en een waarde",
    "Een variabele heeft een naam (de identifier), een type (bv. int) en een waarde (bv. 500). Via de naam lees en wijzig je de waarde.",
    "A variable has a name (the identifier), a type (e.g. int) and a value (e.g. 500). Through the name you read and change the value.",
  ),
  // ---------------------------------------------------------- iteratie / collecties
  q(
    "vv-foreach-kenmerk",
    "loops",
    "Welke uitspraak over de for-each-lus is juist?",
    "Which statement about the for-each loop is correct?",
    [
      "Ze overloopt alle elementen, maar heeft geen index.",
      "Ze geeft je altijd de index van elk element.",
      "Je gebruikt ze om elementen toe te voegen aan de lijst.",
      "Ze werkt enkel met gehele getallen.",
    ],
    "Ze overloopt alle elementen, maar heeft geen index.",
    "Kenmerken uit de cursus: een for-each overloopt elk element, heeft géén index, en is niet bruikbaar om elementen toe te voegen of te verwijderen. Heb je de index nodig, gebruik dan een klassieke for.",
    "Features from the course: a for-each walks over every element, has no index, and cannot be used to add or remove elements. If you need the index, use a classic for loop.",
  ),
  q(
    "vv-foreach-lees",
    "loops",
    "Wat is 'vak' in deze lus?",
    "What is 'vak' in this loop?",
    [
      "de loopvariabele: elk element van vakken, één voor één",
      "de collectie met alle vakken",
      "de index van het huidige element",
      "een methode van de klasse",
    ],
    "de loopvariabele: elk element van vakken, één voor één",
    "In 'for (String vak : vakken)' is vakken de collectie en vak de loopvariabele: ze bevat telkens het volgende element. Je leest het als 'voor elk vak in vakken'.",
    "In 'for (String vak : vakken)' vakken is the collection and vak is the loop variable: it holds the next element each round. You read it as 'for each vak in vakken'.",
    `for (String vak : vakken) {
    System.out.println(vak);
}`,
  ),
  q(
    "vv-for-delen",
    "loops",
    "De klassieke for-lus heeft drie delen tussen de haakjes. Wat is 'i < vakken.size()'?",
    "The classic for loop has three parts in its brackets. What is 'i < vakken.size()'?",
    [
      "de loopvoorwaarde",
      "de startopdracht",
      "de actie na elke ronde",
      "de retourwaarde",
    ],
    "de loopvoorwaarde",
    "De drie delen zijn: startopdracht (int i = 0), loopvoorwaarde (i < vakken.size()) en actie (i++). Zolang de loopvoorwaarde waar is, loopt de lus verder.",
    "The three parts are: start (int i = 0), loop condition (i < vakken.size()) and action (i++). As long as the loop condition is true, the loop keeps going.",
    `for (int i = 0; i < vakken.size(); i++) {
    System.out.println(vakken.get(i));
}`,
  ),
  q(
    "vv-arraylist-methodes",
    "collections",
    "Welke methode gebruik je om het aantal elementen in een ArrayList op te vragen?",
    "Which method gives you the number of elements in an ArrayList?",
    ["size()", "length", "count()", "length()"],
    "size()",
    "Bij een ArrayList gebruik je size(). 'length' (zonder haakjes) is voor een gewone array, en 'length()' is voor een String. Drie gelijkaardige woorden, drie verschillende dingen.",
    "For an ArrayList you use size(). 'length' (no brackets) is for a plain array, and 'length()' is for a String. Three similar words, three different things.",
  ),
  q(
    "vv-arraylist-add",
    "collections",
    "Wat doet de methode toevoegenVak hier?",
    "What does the method toevoegenVak do here?",
    [
      "Ze voegt het vak v achteraan toe aan de lijst vakken.",
      "Ze verwijdert v uit de lijst.",
      "Ze geeft het aantal vakken terug.",
      "Ze vervangt alle vakken door v.",
    ],
    "Ze voegt het vak v achteraan toe aan de lijst vakken.",
    "vakken.add(v) voegt het element v toe aan de ArrayList. De methode heeft geen retourwaarde (void): ze wijzigt enkel de toestand, dus het is een mutator.",
    "vakken.add(v) appends the element v to the ArrayList. The method has no return value (void): it only changes state, so it's a mutator.",
    `public void toevoegenVak(String v) {
    vakken.add(v);
}`,
  ),
  q(
    "vv-arraylist-init",
    "collections",
    "Waarom staat 'this.vakken = new ArrayList<>();' in de constructor?",
    "Why is 'this.vakken = new ArrayList<>();' in the constructor?",
    [
      "Om de lijst aan te maken zodat je er elementen in kunt stoppen.",
      "Om de klasse Student te definiëren.",
      "Om de lijst af te drukken.",
      "Om de lijst te sorteren.",
    ],
    "Om de lijst aan te maken zodat je er elementen in kunt stoppen.",
    "Een veld van het type ArrayList is in het begin 'null' (leeg, wijst naar niets). Pas met 'new ArrayList<>()' bestaat de lijst echt en kun je add() gebruiken. Dat initialiseren hoort in de constructor.",
    "A field of type ArrayList starts out 'null' (pointing at nothing). Only with 'new ArrayList<>()' does the list actually exist and can you use add(). That initialising belongs in the constructor.",
    `public Student(String voornaam, String naam) {
    this.voornaam = voornaam;
    this.naam = naam;
    this.vakken = new ArrayList<>();
}`,
  ),
  q(
    "vv-index-nul",
    "indexing",
    "Wat geeft vakken.get(0) terug?",
    "What does vakken.get(0) return?",
    [
      "het eerste element van de lijst",
      "het laatste element van de lijst",
      "het aantal elementen",
      "een foutmelding",
    ],
    "het eerste element van de lijst",
    "De index begint bij nul, dus get(0) is het eerste element. Het laatste is get(size() - 1). get(size()) zou net buiten de lijst vallen.",
    "The index starts at zero, so get(0) is the first element. The last is get(size() - 1). get(size()) would fall just outside the list.",
  ),
  // ---------------------------------------------------------- Circle (H1 voorbeeld)
  q(
    "vv-circle-methode",
    "oop",
    "Bij de klasse Circle roep je moveRight() aan. Wat verandert daardoor?",
    "On the Circle class you call moveRight(). What changes as a result?",
    [
      "De toestand van het object: de xPosition wordt groter.",
      "De klasse Circle zelf wordt herschreven.",
      "Er wordt een nieuw Circle-object aangemaakt.",
      "Niets, het is een accessor.",
    ],
    "De toestand van het object: de xPosition wordt groter.",
    "moveRight() is een mutator: ze past een veld aan (xPosition) en verschuift zo de cirkel. De klasse verandert niet — alleen de toestand van dít object.",
    "moveRight() is a mutator: it changes a field (xPosition) and so moves the circle. The class doesn't change — only the state of this object.",
  ),
  q(
    "vv-hoofdletter",
    "oop",
    "Waarom schrijven we 'TicketMachine' met een hoofdletter maar 'price' met een kleine letter?",
    "Why is 'TicketMachine' capitalised but 'price' is not?",
    [
      "Klassennamen beginnen met een hoofdletter; velden en variabelen met een kleine letter.",
      "Het maakt niet uit, Java negeert hoofdletters.",
      "Omdat TicketMachine langer is.",
      "Omdat price een gereserveerd woord is.",
    ],
    "Klassennamen beginnen met een hoofdletter; velden en variabelen met een kleine letter.",
    "Een conventie uit de cursus: de naam van een klasse start met een hoofdletter (TicketMachine, Circle, Student). Velden, variabelen en methodes starten met een kleine letter. Java is bovendien hoofdlettergevoelig.",
    "A convention from the course: a class name starts with a capital letter (TicketMachine, Circle, Student). Fields, variables and methods start lowercase. Java is also case-sensitive.",
  ),
];

export const VIVES_UNIT: CodeUnit = {
  id: "code-vives",
  title: "Jouw cursus: examen",
  subtitle: "Exam questions from your VIVES course",
  blurb: "Objecten, klassen, velden, constructors, accessors/mutators, types en lussen — uit 'Objecten eerst'.",
  accent: "262 68% 62%",
  questions: VIVES_QUESTIONS,
};
