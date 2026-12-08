--Amazement Amazing Invitation
local s,id=GetID()
local AMAZEMENT_ATTRACTION=0x15c
local PROMPTS=133418534
local RECOVERY_LOCATIONS=LOCATION_GRAVE|LOCATION_REMOVED
function s.initial_effect(c)
 local activate=Effect.CreateEffect(c)
 activate:SetDescription(aux.Stringid(PROMPTS,0))
 activate:SetType(EFFECT_TYPE_ACTIVATE)
 activate:SetCode(EVENT_FREE_CHAIN)
 activate:SetCategory(CATEGORY_SEARCH|CATEGORY_TOHAND|CATEGORY_EQUIP)
 activate:SetCountLimit(1,id)
 activate:SetCost(s.reveal_cost)
 activate:SetTarget(s.search_target)
 activate:SetOperation(s.search_operation)
 c:RegisterEffect(activate)
 local hand=Effect.CreateEffect(c)
 hand:SetDescription(aux.Stringid(PROMPTS,1))
 hand:SetType(EFFECT_TYPE_SINGLE)
 hand:SetCode(EFFECT_TRAP_ACT_IN_HAND)
 hand:SetCondition(s.can_reveal)
 c:RegisterEffect(hand)
 local early=hand:Clone()
 early:SetCode(EFFECT_TRAP_ACT_IN_SET_TURN)
 early:SetProperty(EFFECT_FLAG_SET_AVAILABLE)
 c:RegisterEffect(early)
 local recover=Effect.CreateEffect(c)
 recover:SetDescription(aux.Stringid(PROMPTS,2))
 recover:SetType(EFFECT_TYPE_QUICK_O)
 recover:SetCode(EVENT_FREE_CHAIN)
 recover:SetProperty(EFFECT_FLAG_CARD_TARGET)
 recover:SetRange(LOCATION_GRAVE)
 recover:SetCountLimit(1,id)
 recover:SetHintTiming(0,TIMINGS_CHECK_MONSTER|TIMING_MAIN_END|TIMING_END_PHASE)
 recover:SetCost(aux.bfgcost)
 recover:SetTarget(s.recover_target)
 recover:SetOperation(s.recover_operation)
 c:RegisterEffect(recover)
end
function s.hidden_trap(c)
 return c:IsType(TYPE_TRAP) and not c:IsPublic()
end
function s.can_reveal(e)
 local c=e:GetHandler()
 return Duel.IsExistingMatchingCard(s.hidden_trap,c:GetControler(),LOCATION_HAND,0,1,c)
end
function s.reveal_cost(e,tp,eg,ep,ev,re,r,rp,chk)
 local c=e:GetHandler()
 if not c:IsLocation(LOCATION_HAND) and not c:IsStatus(STATUS_ACT_FROM_HAND) and not c:IsStatus(STATUS_SET_TURN) then return true end
 if chk==0 then return s.can_reveal(e) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_CONFIRM)
 local g=Duel.SelectMatchingCard(tp,s.hidden_trap,tp,LOCATION_HAND,0,1,1,c)
 Duel.ConfirmCards(1-tp,g)
 Duel.ShuffleHand(tp)
end
function s.arlekino(c)
 return c:IsType(TYPE_MONSTER) and c:IsCode(31600845,94821366) and c:IsAbleToHand()
end
function s.search_target(e,tp,eg,ep,ev,re,r,rp,chk)
 if chk==0 then return Duel.IsExistingMatchingCard(aux.NecroValleyFilter(s.arlekino),tp,LOCATION_DECK|LOCATION_GRAVE,0,1,nil) end
 Duel.SetOperationInfo(0,CATEGORY_TOHAND,nil,1,tp,LOCATION_DECK|LOCATION_GRAVE)
end
function s.attraction(c)
 return c:IsType(TYPE_TRAP) and c:IsSetCard(AMAZEMENT_ATTRACTION)
end
function s.from_extra(c)
 return c:GetSummonLocation()==LOCATION_EXTRA
end
function s.search_operation(e,tp)
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
 local g=Duel.SelectMatchingCard(tp,aux.NecroValleyFilter(s.arlekino),tp,LOCATION_DECK|LOCATION_GRAVE,0,1,1,nil)
 if #g==0 or Duel.SendtoHand(g,nil,REASON_EFFECT)==0 or not g:GetFirst():IsLocation(LOCATION_HAND) then return end
 Duel.ConfirmCards(1-tp,g)
 local choices=Duel.GetMatchingGroup(aux.NecroValleyFilter(s.attraction),tp,LOCATION_HAND|LOCATION_GRAVE,0,nil)
 if #choices==0 or Duel.GetLocationCount(tp,LOCATION_SZONE)<=0
  or not Duel.IsExistingMatchingCard(s.from_extra,tp,0,LOCATION_MZONE,1,nil)
  or not Duel.IsExistingMatchingCard(Card.IsFaceup,tp,LOCATION_MZONE,LOCATION_MZONE,1,nil)
  or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,3)) then return end
 Duel.BreakEffect()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_EQUIP)
 local equip=choices:Select(tp,1,1,nil):GetFirst()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_FACEUP)
 local monster=Duel.SelectMatchingCard(tp,Card.IsFaceup,tp,LOCATION_MZONE,LOCATION_MZONE,1,1,nil):GetFirst()
 if not monster or not Duel.Equip(tp,equip,monster) then return end
 local limit=Effect.CreateEffect(e:GetHandler())
 limit:SetType(EFFECT_TYPE_SINGLE)
 limit:SetCode(EFFECT_EQUIP_LIMIT)
 limit:SetProperty(EFFECT_FLAG_OWNER_RELATE)
 limit:SetReset(RESET_EVENT|RESETS_STANDARD)
 limit:SetLabelObject(monster)
 limit:SetValue(s.equip_limit)
 equip:RegisterEffect(limit)
end
function s.equip_limit(e,c)
 return c==e:GetLabelObject()
end
function s.settable(c)
 return s.attraction(c) and (c:IsLocation(LOCATION_GRAVE) or c:IsFaceup()) and c:IsSSetable()
end
function s.recover_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 local filter=aux.NecroValleyFilter(s.settable)
 if chkc then return chkc:IsControler(tp) and chkc:IsLocation(RECOVERY_LOCATIONS) and filter(chkc) end
 local free_zones=Duel.GetLocationCount(tp,LOCATION_SZONE)
 local monster_count=Duel.GetFieldGroupCount(tp,LOCATION_MZONE,LOCATION_MZONE)
 local max=math.min(monster_count,free_zones)
 if chk==0 then return max>0 and Duel.IsExistingTarget(filter,tp,RECOVERY_LOCATIONS,0,1,nil) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 Duel.SelectTarget(tp,filter,tp,RECOVERY_LOCATIONS,0,1,max,nil)
end
function s.related_settable(c,e)
 return c:IsRelateToEffect(e) and s.settable(c)
end
function s.recover_operation(e,tp)
 local g=Duel.GetChainInfo(0,CHAININFO_TARGET_CARDS)
 if g then
  g=g:Filter(aux.NecroValleyFilter(s.related_settable),nil,e)
  local max=Duel.GetLocationCount(tp,LOCATION_SZONE)
  if max<=0 or #g==0 then return end
  if #g>max then
   Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
   g=g:Select(tp,max,max,nil)
  end
  Duel.SSet(tp,g)
 end
end
