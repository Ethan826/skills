import ts from "typescript"

const isStringLike = (checker, type, seen = new Set()) => {
  if (seen.has(type)) return false
  seen.add(type)
  if (type.flags & ts.TypeFlags.StringLike) return true
  if (type.isUnion() || type.isIntersection()) {
    return type.types.some(member => isStringLike(checker, member, seen))
  }
  if (type.flags & ts.TypeFlags.TypeParameter) {
    const constraint = checker.getBaseConstraintOfType(type)
    return constraint !== undefined && isStringLike(checker, constraint, seen)
  }
  return false
}

export const concatRuleFor = (message, effectMessage) => ({
  meta: {
    type: "problem",
    schema: effectMessage ? [{ enum: ["effect"] }] : [],
    messages: {
      concat: message,
      ...(effectMessage ? { effect: effectMessage } : {}),
    },
  },
  create(context) {
    const services = context.sourceCode.parserServices
    const checker = services.program.getTypeChecker()
    const stringOperand = node =>
      isStringLike(checker, checker.getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(node)))
    const check = node => {
      if (stringOperand(node.left) || stringOperand(node.right)) {
        context.report({ node, messageId: context.options[0] === "effect" ? "effect" : "concat" })
      }
    }
    return {
      "BinaryExpression[operator='+']": check,
      "AssignmentExpression[operator='+=']": check,
    }
  },
})

export const effectConcatMessage =
  "Join strings with String.ReducerConcat.combineAll([...]), or a template literal with text and string expressions."
export const concatRule = concatRuleFor(effectConcatMessage)
