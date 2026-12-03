import type { Unit } from "./types";

/**
 * Her actual course, word for word.
 *
 * This unit is built straight from the VIVES "Objecten eerst" / BlueJ reader
 * (Java, auteurs Katrien Deleu – Yves Seurynck): H1 Objecten en klassen,
 * H2 Klassendefinities, H3 Primitieve types, H4 Basis. These are the exact Dutch
 * words her slides and exam use — "veld", "instantievariabele", "accessor",
 * "mutator", "toekenningsstatement", "loopvariabele" — paired with English and
 * the running example from the course (de TicketMachine, de Circle, de Student).
 *
 * The point is not to teach Java again; she can code. The point is that the
 * exam asks, in Dutch, "wat is het verschil tussen een accessor en een mutator?"
 * and the word, not the idea, is the hurdle.
 */
export const VIVES_UNITS: Unit[] = [
  {
    id: "vives-oop",
    title: "Objecten & klassen (VIVES)",
    subtitle: "Her course: objects, classes, state",
    blurb: "De exacte woorden uit H1–H2 van 'Objecten eerst': object, klasse, veld, toestand, instantie.",
    accent: "255 70% 64%",
    track: "cs",
    terms: [
      {
        nl: "het object",
        en: "the object",
        def: "One concrete thing in your program, made from a class — like one specific ticket machine.",
        example: { nl: "We maken een TicketMachine-object aan.", en: "We create a TicketMachine object." },
      },
      {
        nl: "de klasse",
        en: "the class",
        def: "The blueprint. 'Een klasse beschrijft alle objecten van een bepaalde soort.'",
        note: "Exacte zin uit de cursus. De naam van een klasse start altijd met een hoofdletter: TicketMachine.",
        example: { nl: "Een klasse beschrijft alle objecten van een bepaalde soort.", en: "A class describes all objects of a certain kind." },
      },
      {
        nl: "de instantie",
        en: "the instance",
        altNl: ["het exemplaar"],
        def: "One object made from a class. Making one is called 'instantiëren'.",
        example: { nl: "Elk object is een instantie van zijn klasse.", en: "Every object is an instance of its class." },
      },
      {
        nl: "instantiëren",
        en: "to instantiate",
        def: "To make a new object from a class (with 'new').",
        example: { nl: "Je instantieert een object met het sleutelwoord new.", en: "You instantiate an object with the keyword new." },
      },
      {
        nl: "de toestand",
        en: "the state",
        def: "All the values an object holds right now — the contents of its fields.",
        note: "In BlueJ zie je de toestand in de 'inspector': price = 500, balance = 0.",
        example: { nl: "De toestand van het object verandert als je geld inwerpt.", en: "The state of the object changes when you insert money." },
      },
      {
        nl: "het veld",
        en: "the field",
        altNl: ["de instantievariabele", "de eigenschap", "het attribuut"],
        def: "A variable that belongs to an object and keeps part of its state, e.g. price.",
        note: "De cursus noemt dit door elkaar: 'veld' = 'instantievariabele'. In het Engels ook 'property' of 'attribute'.",
        example: { nl: "De klasse TicketMachine heeft drie velden: price, balance en total.", en: "The TicketMachine class has three fields: price, balance and total." },
      },
      {
        nl: "de instantievariabele",
        en: "the instance variable",
        def: "The textbook's precise word for a field: a variable each instance has its own copy of.",
        example: { nl: "Drie velden, dus drie instantievariabelen.", en: "Three fields, so three instance variables." },
      },
      {
        nl: "de methode",
        en: "the method",
        def: "An action an object can perform — a function that belongs to the class, like getPrice().",
        example: { nl: "Vraag de prijs op via de methode getPrice.", en: "Ask for the price via the method getPrice." },
      },
      {
        nl: "de interactie",
        en: "the interaction",
        def: "Objects calling each other's methods to get work done together.",
        example: { nl: "Hoofdstuk 3 gaat over de interactie van objecten.", en: "Chapter 3 is about the interaction of objects." },
      },
      {
        nl: "het gedrag",
        en: "the behaviour",
        def: "What an object can do — implemented by its methods.",
        example: { nl: "De methodes implementeren het gedrag van de objecten.", en: "The methods implement the behaviour of the objects." },
      },
    ],
  },
  {
    id: "vives-klasse",
    title: "Een klasse schrijven (VIVES)",
    subtitle: "Fields, constructors, accessors, mutators",
    blurb: "H2 Klassendefinities: velden, constructors, accessor- en mutatormethodes, het toekenningsstatement.",
    accent: "210 80% 60%",
    track: "cs",
    terms: [
      {
        nl: "de klassendefinitie",
        en: "the class definition",
        def: "The whole source of one class: its header, then its fields, constructors and methods.",
        example: { nl: "De klassendefinitie begint met public class.", en: "The class definition starts with public class." },
      },
      {
        nl: "de header van de klasse",
        en: "the class header",
        def: "The opening line that names the class, e.g. 'public class TicketMachine'.",
        note: "'public class' zijn gereserveerde woorden; TicketMachine is de naam (hoofdletter!).",
      },
      {
        nl: "het gereserveerde woord",
        en: "the reserved word / keyword",
        altNl: ["het sleutelwoord"],
        def: "A word Java keeps for itself, like public, class, private, new, return.",
        example: { nl: "'public' en 'class' zijn gereserveerde woorden.", en: "'public' and 'class' are reserved words." },
      },
      {
        nl: "de constructor",
        en: "the constructor",
        def: "A special method that sets a new object up correctly the moment it is created (initialiseren).",
        note: "Twee examenfeiten: een constructor heeft DEZELFDE naam als de klasse, en NOOIT een retourwaarde (ook geen void).",
        example: { nl: "De constructor maakt het object aan en initialiseert de velden.", en: "The constructor creates the object and initialises the fields." },
      },
      {
        nl: "initialiseren",
        en: "to initialise",
        def: "To give a field its first value, usually in the constructor.",
        example: { nl: "De constructor initialiseert price met de meegegeven waarde.", en: "The constructor initialises price with the given value." },
      },
      {
        nl: "de parameter",
        en: "the parameter",
        def: "A value a method or constructor receives, named inside the brackets of its header.",
        note: "Let op het verschil: de parameter staat in de definitie; het argument is de concrete waarde die je meegeeft bij de aanroep.",
        example: { nl: "De constructor heeft een parameter voor de prijs.", en: "The constructor has a parameter for the price." },
      },
      {
        nl: "de accessor",
        en: "the accessor (getter)",
        altNl: ["de accessormethode", "de getter"],
        def: "A method that reads and returns a field without changing it, like getPrice().",
        note: "Accessor = opvragen. Herken je aan 'get...' en aan een retourwaarde (int, String, ...).",
        example: { nl: "getBalance is een accessor: ze geeft de balance terug.", en: "getBalance is an accessor: it returns the balance." },
      },
      {
        nl: "de mutator",
        en: "the mutator (setter)",
        altNl: ["de mutatormethode", "de setter"],
        def: "A method that changes the state of the object, like insertMoney().",
        note: "Mutator = wijzigen. Vaak 'set...' of een werkwoord, en meestal void (geen retourwaarde).",
        example: { nl: "insertMoney is een mutator: ze verandert de balance.", en: "insertMoney is a mutator: it changes the balance." },
      },
      {
        nl: "het toekenningsstatement",
        en: "the assignment statement",
        altNl: ["de toekenning", "de toewijzing"],
        def: "A line of the form 'variabele = expressie;' that stores a value in a variable.",
        note: "Leesrichting: rechts wordt berekend en links bewaard. 'price = price + 100;' leest als 'price wordt price plus 100'.",
        example: { nl: "balance = balance + bedrag; is een toekenningsstatement.", en: "balance = balance + bedrag; is an assignment statement." },
      },
      {
        nl: "het conditioneel statement",
        en: "the conditional statement",
        def: "An if/else that chooses between blocks depending on a condition.",
        example: { nl: "Met een conditioneel statement controleer je of er genoeg geld is.", en: "With a conditional statement you check whether there is enough money." },
      },
      {
        nl: "de retourwaarde",
        en: "the return value",
        def: "The value a method hands back with 'return'. A constructor never has one.",
        example: { nl: "De accessor getPrice heeft int als retourwaarde.", en: "The accessor getPrice has int as its return value." },
      },
      {
        nl: "het commentaar",
        en: "the comment",
        def: "Text the compiler ignores: // for one line, /* */ for several, /** */ for Javadoc.",
        note: "Javadoc-commentaar begint met /** en gebruikt tags zoals @author en @version.",
        example: { nl: "Schrijf commentaar bij elke methode.", en: "Write a comment on every method." },
      },
    ],
  },
  {
    id: "vives-types",
    title: "Primitieve types & iteratie (VIVES)",
    subtitle: "Primitive types, variables, loops, ArrayList",
    blurb: "H3 primitieve types en H4 de vier herhalingsstructuren: for-each, for, while en de ArrayList.",
    accent: "150 62% 50%",
    track: "cs",
    terms: [
      {
        nl: "het primitieve type",
        en: "the primitive type",
        def: "A built-in basic type that holds a single simple value: int, double, char, boolean.",
        note: "String is GEEN primitief type — het is een objecttype (met een hoofdletter).",
        example: { nl: "int, double, char en boolean zijn primitieve types.", en: "int, double, char and boolean are primitive types." },
      },
      {
        nl: "het geheel getal (int)",
        en: "the whole number (int)",
        def: "A whole number without a decimal part, e.g. 500.",
        example: { nl: "price is een int, dus een geheel getal.", en: "price is an int, so a whole number." },
      },
      {
        nl: "het kommagetal (double)",
        en: "the decimal number (double)",
        altNl: ["het reëel getal", "het decimaal getal"],
        def: "A number with digits after the decimal point, e.g. 12.5.",
        note: "De cursus zegt 'reëel getal' of 'decimaal getal'; let op: Java gebruikt een punt, geen komma (12.5).",
        example: { nl: "Een double kan een kommagetal zoals 3.14 bewaren.", en: "A double can hold a decimal number like 3.14." },
      },
      {
        nl: "het karakter (char)",
        en: "the character (char)",
        def: "A single character, written between single quotes: 'A'.",
        example: { nl: "char letter = 'A'; bewaart één karakter.", en: "char letter = 'A'; stores a single character." },
      },
      {
        nl: "de booleaanse waarde (boolean)",
        en: "the boolean value",
        def: "A value that is either true or false — 'waar of onwaar'.",
        example: { nl: "isVisible is een boolean: waar of onwaar.", en: "isVisible is a boolean: true or false." },
      },
      {
        nl: "het objecttype",
        en: "the object type / reference type",
        def: "A type whose values are objects, like String — written with a capital letter.",
        example: { nl: "String is een objecttype, geen primitief type.", en: "String is an object type, not a primitive type." },
      },
      {
        nl: "de variabele",
        en: "the variable",
        def: "A named place for a value. It has three things: een naam, een type en een waarde.",
        note: "De naam heet ook de 'identifier'. Drie zaken: naam (identifier), type, waarde.",
        example: { nl: "Een variabele heeft een naam, een type en een waarde.", en: "A variable has a name, a type and a value." },
      },
      {
        nl: "de typecasting",
        en: "type casting",
        def: "Converting a value from one type to another; can be implicit or explicit ((int)x).",
        note: "Impliciet: Java doet het zelf (int → double). Expliciet: jij dwingt het met (type), bv. (int) 3.9 → 3.",
        example: { nl: "Met expliciete typecasting maak je van een double een int.", en: "With explicit type casting you turn a double into an int." },
      },
      {
        nl: "de herhalingsstructuur",
        en: "the loop / iteration structure",
        altNl: ["de iteratie", "de lus"],
        def: "A structure that repeats a block. The course lists four: for-each, for, while, while met Iterator.",
        example: { nl: "Er zijn vier herhalingsstructuren in de cursus.", en: "There are four loop structures in the course." },
      },
      {
        nl: "de for-each-lus",
        en: "the for-each loop",
        def: "Walks over every element of a collection; has no index and can't add or remove elements.",
        note: "Kenmerken uit de cursus: alle elementen overlopen, GEEN index, niet bruikbaar om toe te voegen of te verwijderen.",
        example: { nl: "for (String vak : vakken) overloopt elk vak.", en: "for (String vak : vakken) walks over each subject." },
      },
      {
        nl: "de loopvariabele",
        en: "the loop variable",
        def: "The variable that changes each round of a loop, e.g. 'vak' or 'i'.",
        example: { nl: "In for (int i = 0; ...) is i de loopvariabele.", en: "In for (int i = 0; ...) i is the loop variable." },
      },
      {
        nl: "de loopvoorwaarde",
        en: "the loop condition",
        def: "The test that decides whether a for/while loop runs again, e.g. i < vakken.size().",
        note: "De klassieke for heeft drie delen: startopdracht (int i = 0), loopvoorwaarde (i < n) en actie (i++).",
        example: { nl: "Zolang de loopvoorwaarde waar is, herhaalt de lus.", en: "As long as the loop condition is true, the loop repeats." },
      },
      {
        nl: "de ArrayList",
        en: "the ArrayList",
        altNl: ["de lijst", "de collectie"],
        def: "A collection that grows and shrinks; you reach it via add(), get(i) and size().",
        note: "Importeren met 'import java.util.ArrayList;'. Je zegt welk type erin zit: ArrayList<String>.",
        example: { nl: "private ArrayList<String> vakken; bewaart een lijst namen.", en: "private ArrayList<String> vakken; holds a list of names." },
      },
      {
        nl: "het element",
        en: "the element",
        def: "One item inside a collection or array.",
        example: { nl: "vakken.get(0) geeft het eerste element terug.", en: "vakken.get(0) returns the first element." },
      },
      {
        nl: "de index",
        en: "the index",
        def: "The position of an element, counted from 0. The first element has index 0.",
        example: { nl: "De index begint bij nul, dus get(0) is het eerste element.", en: "The index starts at zero, so get(0) is the first element." },
      },
    ],
  },
];
