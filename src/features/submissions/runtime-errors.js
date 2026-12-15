// What a runtime error means. BOJ shows only its kind, e.g. "런타임 에러 (OutOfBounds)".
BOJ.runtimeErrors = (() => {
  // What a runtime error's kind means, by kind as BOJ writes it.
  const MEANINGS = {
    // C / C++
    Segfault:
      'Segmentation fault: memory that is not yours (an index past the end, a null or freed pointer, or a recursion too deep)',
    OutOfBounds: 'An index outside an array or container (std::vector::at, std::string::at, …)',
    DivisionByZero: 'Division (or %) by zero',
    FloatingPointException: 'Floating point exception: usually integer division (or %) by zero',
    AssertionFailed: 'An assert failed',
    BusError: 'Bus error: a bad memory access, often a stack overflow from deep recursion',
    DoubleFree: 'Memory was freed twice (or corrupted)',
    InvalidPointer: 'free / delete of a pointer that was not allocated',
    InvalidNextSize: 'The heap was corrupted: a write past the end of an allocated block',
    MemoryCorruption: 'The heap was corrupted: a write past the end of an allocated block',
    CorruptedList: 'The heap was corrupted: a write past the end of an allocated block',
    WithoutReturning: 'A function that returns a value ended without return',
    PastTheEndIterator: 'An iterator moved past the end (or before the beginning) of a container',
    bad_alloc: 'std::bad_alloc: memory could not be allocated (too much, or a negative size)',
    bad_array_new_length: 'std::bad_array_new_length: new[] with a negative or too large size',
    out_of_range: 'std::out_of_range: at(), substr() or stoi() outside the valid range',
    length_error: 'std::length_error: a container grown past its maximum size (often a negative size)',
    invalid_argument: 'std::invalid_argument: stoi() / stol() of text that is not a number',
    IntegerOverflow: 'Signed integer overflow',
    AccessNullPointer: 'A null pointer was used',
    StackOverflow: 'Stack overflow: recursion too deep',
    // Python
    ValueError:
      'ValueError: a value of the right type but wrong content, e.g. int() of text that is not a number, or unpacking the wrong count',
    IndexError: 'IndexError: an index outside a list or string',
    KeyError: 'KeyError: a key that is not in the dict',
    TypeError: 'TypeError: an operation on the wrong type, e.g. str + int or calling None',
    NameError: 'NameError: a name that is not defined (a typo, or used before assignment)',
    ZeroDivisionError: 'ZeroDivisionError: division (or %) by zero',
    RecursionError: 'RecursionError: recursion too deep; raise the limit with sys.setrecursionlimit or loop instead',
    EOFError: 'EOFError: input() after the end of the input (reading more lines than there are)',
    AttributeError: 'AttributeError: a method or attribute the object does not have',
    UnboundLocalError: 'UnboundLocalError: a local variable used before assignment (missing global / nonlocal?)',
    ModuleNotFoundError: 'ModuleNotFoundError: a module BOJ does not have',
    ImportError: 'ImportError: a module or name that cannot be imported',
    OverflowError: 'OverflowError: a number too large (e.g. a float result)',
    MemoryError: 'MemoryError: out of memory',
    SyntaxError: 'SyntaxError: the code does not parse',
    IndentationError: 'IndentationError: inconsistent indentation',
    AssertionError: 'AssertionError: an assert failed',
    StopIteration: 'StopIteration: next() on an exhausted iterator',
    // Java / Kotlin
    NoSuchElement: 'java.util.NoSuchElementException: reading past the end of the input (Scanner / StringTokenizer)',
    InputMismatch: 'java.util.InputMismatchException: input of another type than read (e.g. nextInt() on text)',
    NumberFormat: 'java.lang.NumberFormatException: parsing text that is not a number (or out of range)',
    IndexOutOfBounds: 'java.lang.IndexOutOfBoundsException: an index outside a list',
    ArrayIndexOutOfBounds: 'java.lang.ArrayIndexOutOfBoundsException: an index outside an array',
    StringIndexOutOfBounds: 'java.lang.StringIndexOutOfBoundsException: an index outside a string',
    '/ by zero': 'java.lang.ArithmeticException: division (or %) by zero',
    Arithmetic: 'java.lang.ArithmeticException: e.g. division by zero',
    NullPointer: 'java.lang.NullPointerException: a null reference was used',
    NegativeArraySize: 'java.lang.NegativeArraySizeException: an array of negative size',
    ClassCast: 'java.lang.ClassCastException: a cast to a type the object is not',
    ConcurrentModification: 'java.util.ConcurrentModificationException: a collection changed while iterating over it',
    IllegalArgument: 'java.lang.IllegalArgumentException: an argument a method does not accept',
    IllegalState: 'java.lang.IllegalStateException: a call at the wrong time',
    EmptyStack: 'java.util.EmptyStackException: pop() / peek() on an empty Stack',
    UnsupportedOperation: 'java.lang.UnsupportedOperationException: e.g. add() to a list from List.of / Arrays.asList',
    FileNotFound: 'java.io.FileNotFoundException: opening a file; read System.in instead',
    IO: 'java.io.IOException',
    'main class Main': 'Could not find or load main class Main: the public class must be named Main',
    'No main': 'No main method: write public static void main(String[] args) in class Main',
    // JavaScript (node.js)
    StackSizeExceeded: 'RangeError: maximum call stack size exceeded (recursion too deep)',
    ENOENT: 'No such file: read the input from /dev/stdin',
  };

  // kind: as BOJ writes it -> its explanation, or '' when it is not known.
  const explain = (kind) => MEANINGS[kind] ?? '';

  return { explain };
})();
