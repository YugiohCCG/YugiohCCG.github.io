--Amazement Animator Stella
local s,id=GetID()
local AMAZEMENT=0x15b
local ATTRACTION=0x15c
local PROMPTS=133148471
local SET_LOCATIONS=LOCATION_DECK|LOCATION_GRAVE
function s.initial_effect(c)
 local hand=Effect.CreateEffect(c)
 hand:SetDescription(aux.Stringid(PROMPTS,0))
 hand:SetType(EFFECT_TYPE_QUICK_O)
 hand:SetCode(EVENT_FREE_CHAIN)
 hand:SetRange(LOCATION_HAND)
 hand:SetCountLimit(1,id)
 hand:SetCost(s.reveal)
 hand:SetTarget(s.hand_target)
 hand:SetOperation(s.hand_operation)
 c:RegisterEffect(hand)
 local reset=Effect.CreateEffect(c)
 reset:SetDescription(aux.Stringid(PROMPTS,1))
 reset:SetType(EFFECT_TYPE_IGNITION)
 reset:SetRange(LOCATION_MZONE)
 reset:SetProperty(EFFECT_FLAG_CARD_TARGET)
 reset:SetCountLimit(1,id+1)
 reset:SetTarget(s.reset_target)
 reset:SetOperation(s.reset_operation)
 c:RegisterEffect(reset)
end
function s.reveal(e,tp,eg,ep,ev,re,r,rp,chk)
 local c=e:GetHandler()
 if chk==0 then return not c:IsPublic() end
 Duel.ConfirmCards(1-tp,c)
 Duel.ShuffleHand(tp)
end
function s.searchable(c)
 return c:IsSetCard(AMAZEMENT) and c:IsType(TYPE_MONSTER) and c:IsAbleToHand()
end
function s.settable(c)
 return c:IsType(TYPE_TRAP) and (c:IsSetCard(AMAZEMENT) or c:IsSetCard(ATTRACTION)) and c:IsSSetable()
end
function s.hand_target(e,tp,eg,ep,ev,re,r,rp,chk)
 local c=e:GetHandler()
 local own_turn=Duel.GetTurnPlayer()==tp
 if chk==0 then
  if Duel.GetLocationCount(tp,LOCATION_MZONE)<=0 or not c:IsCanBeSpecialSummoned(e,0,tp,false,false) then return false end
  if own_turn then return Duel.IsExistingMatchingCard(s.searchable,tp,LOCATION_DECK,0,1,nil) end
  return Duel.GetLocationCount(tp,LOCATION_SZONE)>0
   and Duel.IsExistingMatchingCard(aux.NecroValleyFilter(s.settable),tp,SET_LOCATIONS,0,1,nil)
 end
 e:SetLabel(own_turn and 1 or 0)
 e:SetCategory(own_turn and (CATEGORY_SEARCH|CATEGORY_TOHAND|CATEGORY_SPECIAL_SUMMON) or CATEGORY_SPECIAL_SUMMON)
 if own_turn then Duel.SetOperationInfo(0,CATEGORY_TOHAND,nil,1,tp,LOCATION_DECK) end
 Duel.SetOperationInfo(0,CATEGORY_SPECIAL_SUMMON,c,1,0,0)
end
function s.hand_operation(e,tp)
 local c=e:GetHandler()
 if e:GetLabel()==1 then
  Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
  local g=Duel.SelectMatchingCard(tp,s.searchable,tp,LOCATION_DECK,0,1,1,nil)
  if #g==0 or Duel.SendtoHand(g,nil,REASON_EFFECT)==0 or not g:GetFirst():IsLocation(LOCATION_HAND) then return end
  Duel.ConfirmCards(1-tp,g)
  Duel.BreakEffect()
  if c:IsRelateToEffect(e) then Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP) end
  return
 end
 if not c:IsRelateToEffect(e) or Duel.SpecialSummon(c,0,tp,tp,false,false,POS_FACEUP)==0 then return end
 if Duel.GetLocationCount(tp,LOCATION_SZONE)<=0 then return end
 Duel.BreakEffect()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 local trap=Duel.SelectMatchingCard(tp,aux.NecroValleyFilter(s.settable),tp,SET_LOCATIONS,0,1,1,nil):GetFirst()
 if not trap or Duel.SSet(tp,trap)==0 then return end
 local permission=Effect.CreateEffect(c)
 permission:SetDescription(aux.Stringid(PROMPTS,2))
 permission:SetType(EFFECT_TYPE_SINGLE)
 permission:SetCode(EFFECT_TRAP_ACT_IN_SET_TURN)
 permission:SetProperty(EFFECT_FLAG_SET_AVAILABLE)
 permission:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_END)
 trap:RegisterEffect(permission)
end
function s.equipped(c)
 return c:IsFaceup() and c:IsType(TYPE_TRAP) and c:IsSetCard(ATTRACTION) and c:GetEquipTarget()~=nil and c:IsCanTurnSet()
end
function s.reset_target(e,tp,eg,ep,ev,re,r,rp,chk,chkc)
 if chkc then return chkc:IsControler(tp) and chkc:IsLocation(LOCATION_SZONE) and s.equipped(chkc) end
 if chk==0 then return Duel.IsExistingTarget(s.equipped,tp,LOCATION_SZONE,0,1,nil) end
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 Duel.SelectTarget(tp,s.equipped,tp,LOCATION_SZONE,0,1,1,nil)
end
function s.other_attraction(c,original)
 return c:IsType(TYPE_TRAP) and c:IsSetCard(ATTRACTION) and not c:IsCode(original) and c:IsSSetable()
end
function s.reset_operation(e,tp)
 local tc=Duel.GetFirstTarget()
 if not tc:IsRelateToEffect(e) or not s.equipped(tc) or not tc:IsControler(tp) then return end
 local name=tc:GetCode()
 tc:CancelToGrave()
 if Duel.ChangePosition(tc,POS_FACEDOWN_DEFENSE)==0 then return end
 Duel.RaiseEvent(tc,EVENT_SSET,e,REASON_EFFECT,tp,tp,0)
 local group=Duel.GetMatchingGroup(aux.NecroValleyFilter(s.other_attraction),tp,SET_LOCATIONS,0,nil,name)
 if #group==0 or Duel.GetLocationCount(tp,LOCATION_SZONE)<=0 or not Duel.SelectYesNo(tp,aux.Stringid(PROMPTS,3)) then return end
 Duel.BreakEffect()
 Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_SET)
 Duel.SSet(tp,group:Select(tp,1,1,nil))
end
