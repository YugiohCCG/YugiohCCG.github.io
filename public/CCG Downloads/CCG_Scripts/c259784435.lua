-- Hadalpod Challenge
local s=c259784435
local ID=259784435
local SET=0x34FE
local PROMPTS=133784435

function s.initial_effect(c)
	local activate=Effect.CreateEffect(c)
	activate:SetDescription(aux.Stringid(PROMPTS,0))
	activate:SetType(EFFECT_TYPE_ACTIVATE)
	activate:SetCode(EVENT_FREE_CHAIN)
	activate:SetCost(s.activation_cost)
	c:RegisterEffect(activate)

	local early=Effect.CreateEffect(c)
	early:SetDescription(aux.Stringid(PROMPTS,1))
	early:SetType(EFFECT_TYPE_SINGLE)
	early:SetCode(EFFECT_TRAP_ACT_IN_SET_TURN)
	early:SetValue(ID)
	early:SetProperty(EFFECT_FLAG_SET_AVAILABLE+EFFECT_FLAG_CANNOT_DISABLE+EFFECT_FLAG_UNCOPYABLE)
	early:SetCondition(s.early_condition)
	c:RegisterEffect(early)

	local field=Effect.CreateEffect(c)
	field:SetDescription(aux.Stringid(PROMPTS,2))
	field:SetType(EFFECT_TYPE_QUICK_O)
	field:SetCode(EVENT_FREE_CHAIN)
	field:SetRange(LOCATION_SZONE)
	field:SetCategory(CATEGORY_TOHAND)
	field:SetCountLimit(1,ID)
	field:SetCondition(function() return Duel.GetCurrentPhase()==PHASE_MAIN1 or Duel.GetCurrentPhase()==PHASE_MAIN2 end)
	field:SetCost(s.recovery_cost)
	field:SetTarget(s.field_target)
	field:SetOperation(s.field_operation)
	c:RegisterEffect(field)

	local grave=Effect.CreateEffect(c)
	grave:SetDescription(aux.Stringid(PROMPTS,3))
	grave:SetType(EFFECT_TYPE_QUICK_O)
	grave:SetCode(EVENT_FREE_CHAIN)
	grave:SetRange(LOCATION_GRAVE)
	grave:SetCategory(CATEGORY_REMOVE)
	grave:SetCountLimit(1,ID+100)
	grave:SetCost(s.grave_cost)
	grave:SetTarget(s.grave_target)
	grave:SetOperation(s.grave_operation)
	c:RegisterEffect(grave)
end

function s.early_condition(e)
	local c=e:GetHandler()
	return c:IsLocation(LOCATION_SZONE) and c:IsStatus(STATUS_SET_TURN)
end

function s.send_filter(c,monster,exclude)
	return c:IsSetCard(SET) and c:IsAbleToGraveAsCost()
		and (not monster or c:IsType(TYPE_MONSTER)) and (not exclude or not c:IsCode(ID))
end

function s.activation_cost(e,tp,eg,ep,ev,re,r,rp,chk)
	local c=e:GetHandler()
	if not c:IsStatus(STATUS_SET_TURN) then return true end
	for _,permission in ipairs({c:IsHasEffect(EFFECT_TRAP_ACT_IN_SET_TURN)}) do
		if permission:GetOwner()~=c then return true end
	end
	if chk==0 then return Duel.IsExistingMatchingCard(s.send_filter,tp,LOCATION_HAND+LOCATION_ONFIELD,0,1,c,true,false) end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
	local sent=Duel.SelectMatchingCard(tp,s.send_filter,tp,LOCATION_HAND+LOCATION_ONFIELD,0,1,1,c,true,false)
	Duel.SendtoGrave(sent,REASON_COST)
end

function s.grave_cost(e,tp,eg,ep,ev,re,r,rp,chk)
	local c=e:GetHandler()
	if chk==0 then return c:IsAbleToRemoveAsCost()
		and Duel.IsExistingMatchingCard(s.send_filter,tp,LOCATION_ONFIELD,0,1,nil,false,false) end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
	local sent=Duel.SelectMatchingCard(tp,s.send_filter,tp,LOCATION_ONFIELD,0,1,1,nil,false,false)
	Duel.Remove(c,POS_FACEUP,REASON_COST)
	Duel.SendtoGrave(sent,REASON_COST)
end

function s.recovery_cost(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.IsExistingMatchingCard(s.send_filter,tp,LOCATION_HAND+LOCATION_ONFIELD,0,1,nil,false,true) end
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_TOGRAVE)
	Duel.SendtoGrave(Duel.SelectMatchingCard(tp,s.send_filter,tp,LOCATION_HAND+LOCATION_ONFIELD,0,1,1,nil,false,true),REASON_COST)
end

function s.field_filter(c)
	return c:IsSetCard(SET) and c:IsAbleToHand() and (not c:IsLocation(LOCATION_REMOVED) or c:IsFaceup()) and not c:IsHasEffect(EFFECT_NECRO_VALLEY)
end

function s.field_target(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.IsExistingMatchingCard(s.field_filter,tp,LOCATION_GRAVE+LOCATION_REMOVED,0,1,nil) end
end

function s.field_operation(e,tp)
	if not e:GetHandler():IsRelateToEffect(e) then return end
	
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_ATOHAND)
	local selected=Duel.SelectMatchingCard(tp,s.field_filter,tp,LOCATION_GRAVE+LOCATION_REMOVED,0,1,1,nil)
	if selected:GetCount()==1 then
		if Duel.SendtoHand(selected,nil,REASON_EFFECT)>0 then Duel.ConfirmCards(1-tp,selected) end
	end
end

function s.grave_filter(c)
	return c:IsAbleToRemove()
end

function s.grave_target(e,tp,eg,ep,ev,re,r,rp,chk)
	if chk==0 then return Duel.IsExistingMatchingCard(s.grave_filter,tp,0,LOCATION_ONFIELD,1,nil) end
end

function s.grave_operation(e,tp)
	
	
	Duel.Hint(HINT_SELECTMSG,tp,HINTMSG_REMOVE)
	local selected=Duel.SelectMatchingCard(tp,s.grave_filter,tp,0,LOCATION_ONFIELD,1,1,nil)
	if selected:GetCount()==1 then
		Duel.Remove(selected,POS_FACEUP,REASON_EFFECT)
	end
end
